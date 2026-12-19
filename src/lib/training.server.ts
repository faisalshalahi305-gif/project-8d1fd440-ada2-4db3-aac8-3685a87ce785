import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import { z } from 'zod';
import { kinds,ruleSchema,attemptSchema } from './model';
import { checked } from './data.server';
import { streamResponse,GatewayError } from '@lovable.dev/ai-gateway';
export async function readRules(db:SupabaseClient<Database>,userId:string){
 const [base,reviews]=await Promise.all([db.from('book_rules').select('*').order('number').order('id').limit(500),db.from('rule_reviews').select('*').eq('owner_id',userId).limit(500)]);
 const rows=checked(base)??[],changes=checked(reviews)??[];
 return rows.map(r=>{const edit=changes.find(v=>v.rule_id===r.id);return ruleSchema.parse({...r,...(edit??{}),id:r.id,approved:edit?.approved??r.approved});});
}
export async function readAttempt(db:SupabaseClient<Database>,userId:string,id:string){const row=checked(await db.from('attempts').select('*').eq('owner_id',userId).eq('id',id).single());return attemptSchema.parse(row);}
const extractionSchema=z.object({rules:z.array(z.object({title:z.string(),page:z.number().int(),content:z.string(),example:z.string(),solution:z.string(),kind:z.enum(kinds)}))});
export async function extractPages(images:{page:number;data:string}[]){
 try{
 const stream=await streamResponse({model:'openai/gpt-6-astra',reasoning:{effort:'low'},text:{format:{type:'json_schema',name:'book_rules',strict:true,schema:z.toJSONSchema(extractionSchema)}},input:[{role:'user',content:[{type:'input_text',text:`استخرج قواعد كتاب القدرات الكمي من صور الصفحات ${images.map(i=>i.page).join(',')} بالترتيب من اليمين إلى اليسار. القاعدة لا السؤال هي الوحدة. احفظ نص القاعدة كاملاً ومثالاً أصلياً واضحاً وطريقة الحل الأصلية. لا تختلق حلاً، اترك solution فارغاً إذا لا يظهر. صحح اتجاه الأرقام والمعادلات فقط؛ استخدم الأرقام اللاتينية في المعادلات. kind نوع القالب الموافق للمثال وليس مجرد العنوان. إن لم يوجد تطابق موثوق مع القوالب ${kinds.join(',')} اختر unsupported. الجذر التربيعي فقط يطابق root، لا تستخدمه للتكعيبي. أعد JSON وفق المخطط. الصفحة هي الرقم الموجود في النص التالي لكل صورة.`},...images.flatMap(i=>[{type:'input_text' as const,text:`الصفحة ${i.page}`},{type:'input_image' as const,image_url:i.data,detail:'high' as const}])]}]});
 let text='';for await(const event of stream){if(event.type==='response.output_text.delta')text+=event.delta;if(event.type==='response.incomplete')throw new Error('لم تكتمل القراءة.');}
 return extractionSchema.parse(JSON.parse(text));
 }catch(error){if(error instanceof GatewayError){console.error('Book extraction',error.code,error.ids);throw new Error('تعذرت قراءة الصفحات بالذكاء الاصطناعي. بقي الكتاب محفوظاً؛ يمكنك إعادة المحاولة يدوياً أو إضافة القاعدة.');}throw new Error('لم تكتمل قراءة القواعد. راجع الصفحات أو أضف القاعدة يدوياً.');}
}
