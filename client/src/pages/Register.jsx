import {useRef,useState} from 'react';
import {Link,useNavigate} from 'react-router-dom';
import {AlertCircle,Building2,Check,Loader2,Phone,Send,ShieldCheck,User,UserRound} from 'lucide-react';
import CameraCapture from '../components/CameraCapture';
import {FieldError} from '../layouts/ui';
import api,{messageOf} from '../services/api';
import {visitorRules,validateVisitor,cleanVisitor} from '../utils/validation';

const FIELDS=[
  {name:'fullName',label:'Full name',type:'text',Icon:User,max:100,auto:'name'},
  {name:'mobileNumber',label:'Mobile number',type:'tel',Icon:Phone,max:20,auto:'tel',mode:'tel'},
  {name:'organization',label:'Organization',type:'text',Icon:Building2,max:120,auto:'organization'},
  {name:'hostName',label:'Person you are visiting',type:'text',Icon:UserRound,max:100,auto:'off'}
];
const BLANK={fullName:'',mobileNumber:'',organization:'',purpose:'',hostName:''};
const bad=e=>e?'!border-red-400':'';

function Step({n,done,label}){
  return <div className="flex items-center gap-2">
    <span className={`w-6 h-6 rounded-full grid place-items-center text-xs font-bold shrink-0 ${done?'bg-emerald-500 text-white':'bg-white text-slate-500 border border-slate-300'}`}>{done?<Check size={14} strokeWidth={3}/>:n}</span>
    <span className={`text-sm ${done?'text-slate-900 font-medium':'text-slate-500'}`}>{label}</span>
  </div>;
}

export default function Register(){
  const [form,setForm]=useState(BLANK),[photo,setPhoto]=useState(''),[errors,setErrors]=useState({}),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const nav=useNavigate(),photoRef=useRef(null);
  const detailsDone=Object.keys(visitorRules).every(k=>!visitorRules[k](form[k]));

  const change=e=>{
    const {name}=e.target;
    const value=name==='mobileNumber'?e.target.value.replace(/[^\d+ ()-]/g,''):e.target.value; // block letters/symbols in the phone box
    setForm(f=>({...f,[name]:value}));
    if(errors[name])setErrors(x=>({...x,[name]:visitorRules[name](value)})); // re-check live once a field has been flagged
  };
  const blur=e=>{const {name,value}=e.target;setErrors(x=>({...x,[name]:visitorRules[name](value)}));};
  const capture=p=>{setPhoto(p);if(p)setErrors(x=>({...x,photo:''}));};

  const submit=async e=>{
    e.preventDefault();setError('');
    const found=validateVisitor(form);
    if(!photo)found.photo='Please capture a live photograph.';
    setErrors(found);
    const first=Object.keys(found)[0];
    if(first){
      setError('Please fix the highlighted fields and try again.');
      if(first==='photo')photoRef.current?.scrollIntoView({behavior:'smooth',block:'center'});
      else document.getElementById(`reg-${first}`)?.focus();
      return;
    }
    setBusy(true);
    try{
      const blob=await(await fetch(photo)).blob(),fd=new FormData();
      Object.entries(cleanVisitor(form)).forEach(([k,v])=>fd.append(k,v));
      fd.append('photo',blob,'visitor.jpg');
      const {data}=await api.post('/public/visits',fd);
      nav(`/status/${data.trackingToken}`,{state:{newVisit:true}});
    }catch(err){
      const fe=err.response?.data?.errors;
      if(fe&&typeof fe==='object')setErrors(fe);
      setError(messageOf(err));
    }finally{setBusy(false);}
  };

  return <div className="min-h-screen bg-gradient-to-b from-blue-50 via-slate-50 to-slate-50 py-6 sm:py-10 px-4">
    <div className="max-w-5xl mx-auto">
      <div className="text-center mb-6 sm:mb-8">
        <div className="inline-flex items-center gap-2 bg-white border border-slate-200 rounded-full pl-1.5 pr-3.5 py-1.5 shadow-sm mb-4">
          <span className="bg-blue-600 text-white p-1.5 rounded-full"><ShieldCheck size={16}/></span>
          <span className="text-sm font-semibold">Visitor<span className="text-blue-600">Desk</span></span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold">Visitor registration</h1>
        <p className="muted mt-2 text-sm sm:text-base max-w-xl mx-auto">Please provide your details to request access to the organization.</p>
        <div className="flex items-center justify-center gap-3 sm:gap-5 mt-5">
          <Step n={1} done={detailsDone} label="Your details"/>
          <span className="h-px w-8 sm:w-12 bg-slate-300"/>
          <Step n={2} done={!!photo} label="Live photo"/>
        </div>
      </div>

      <form onSubmit={submit} noValidate className="panel overflow-hidden">
        <div className="grid lg:grid-cols-5">
          <section className="lg:col-span-3 p-5 sm:p-8 space-y-5">
            <div><h2 className="font-semibold text-lg">Your details</h2><p className="muted text-sm mt-0.5">Tell us who you are and who you are visiting.</p></div>
            <div className="grid sm:grid-cols-2 gap-4">
              {FIELDS.map(({name,label,type,Icon,max,auto,mode})=>
                <div key={name}>
                  <label htmlFor={`reg-${name}`} className="block text-sm font-medium text-slate-700">{label}</label>
                  <div className="relative mt-1.5">
                    <Icon size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"/>
                    <input id={`reg-${name}`} required name={name} type={type} inputMode={mode} autoComplete={auto} value={form[name]} onChange={change} onBlur={blur} maxLength={max}
                      aria-invalid={!!errors[name]} aria-describedby={errors[name]?`reg-${name}-err`:undefined}
                      className={`field block ${bad(errors[name])}`} style={{paddingLeft:40}}/>
                  </div>
                  <FieldError id={`reg-${name}-err`}>{errors[name]}</FieldError>
                </div>)}
            </div>
            <div>
              <label htmlFor="reg-purpose" className="block text-sm font-medium text-slate-700">
                <span className="flex justify-between items-end">Purpose of visit<span className="text-xs font-normal text-slate-400">{form.purpose.length}/500</span></span>
              </label>
              <textarea id="reg-purpose" required name="purpose" value={form.purpose} onChange={change} onBlur={blur} maxLength={500} placeholder="Briefly describe the reason for your visit"
                aria-invalid={!!errors.purpose} aria-describedby={errors.purpose?'reg-purpose-err':undefined}
                className={`field block mt-1.5 min-h-28 resize-y ${bad(errors.purpose)}`}/>
              <FieldError id="reg-purpose-err">{errors.purpose}</FieldError>
            </div>
          </section>

          <section ref={photoRef} className="lg:col-span-2 p-5 sm:p-8 bg-slate-50 border-t lg:border-t-0 lg:border-l border-slate-100">
            <h2 className="font-semibold text-lg">Live photograph</h2>
            <p className="muted text-sm mt-0.5">Face the camera in good light so your host can recognise you.</p>
            <div className="mt-4"><CameraCapture onCapture={capture}/></div>
            <FieldError id="reg-photo-err">{errors.photo}</FieldError>
          </section>
        </div>

        <div className="p-5 sm:p-8 border-t border-slate-100 space-y-4">
          {error&&<div role="alert" className="alert alert-error"><AlertCircle size={18} className="shrink-0 mt-0.5"/><div>{error}</div></div>}
          <button disabled={busy} className="btn btn-primary w-full !py-3 text-base">
            {busy?<><Loader2 size={18} className="animate-spin"/> Submitting request…</>:<><Send size={17}/> Submit visitor request</>}
          </button>
          <p className="text-xs muted text-center">Your information and photograph will be used for visitor authorization and retained according to the organization’s policy.</p>
        </div>
      </form>

      <p className="text-center text-sm muted mt-6">
        Staff or administrator? <Link to="/login" className="text-blue-700 font-medium underline hover:text-blue-800">Admin sign in</Link>
      </p>
      <p className="text-center text-xs muted mt-2">Secure visitor registration</p>
    </div>
  </div>;
}