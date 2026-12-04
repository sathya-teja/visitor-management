import {useRef,useState} from 'react';
import {Link,useNavigate} from 'react-router-dom';
import {AlertCircle,ArrowUpRight,Building2,Check,Loader2,Phone,User,UserRound} from 'lucide-react';
import CameraCapture from '../components/CameraCapture';
import Brand from '../components/Brand';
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
  return <div className="flex items-center gap-2 glass rounded-full pl-1 pr-3 sm:pl-1.5 sm:pr-4 py-1 sm:py-1.5 min-w-0">
    <span className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full grid place-items-center text-xs font-bold shrink-0 ${done?'bg-emerald-500 text-white':'bg-blue-50 text-blue-700'}`}>{done?<Check size={13} strokeWidth={3}/>:n}</span>
    <span className={`text-xs sm:text-sm whitespace-nowrap ${done?'text-slate-900 font-semibold':'text-slate-600 font-medium'}`}>{label}</span>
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

  return <div className="min-h-screen py-5 sm:py-10 px-3 sm:px-4 overflow-x-hidden">
    <div className="max-w-5xl mx-auto w-full">
      <div className="flex justify-center mb-5 sm:mb-10"><Brand/></div>

      <div className="text-center mb-5 sm:mb-9 px-1">
        <p className="eyebrow">Visitor registration</p>
        <h1 className="text-[1.65rem] min-[400px]:text-3xl sm:text-4xl lg:text-5xl font-semibold mt-2 sm:mt-3 leading-[1.2] break-words"><span className="gradient-text">Register your visit</span> in minutes</h1>
        <p className="muted mt-2.5 sm:mt-3 text-[13px] sm:text-base max-w-xl mx-auto">Please provide your details to request access to the organization.</p>
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-4 mt-4 sm:mt-6">
          <Step n={1} done={detailsDone} label="Your details"/>
          <span className="hidden min-[380px]:block h-px w-5 sm:w-10 bg-slate-300"/>
          <Step n={2} done={!!photo} label="Live photo"/>
        </div>
      </div>

      <form onSubmit={submit} noValidate className="panel overflow-hidden !rounded-3xl sm:!rounded-[28px]">
        <div className="grid lg:grid-cols-5">
          <section className="lg:col-span-3 min-w-0 p-4 min-[400px]:p-5 sm:p-8 lg:p-9 space-y-4 sm:space-y-5">
            <div><h2 className="font-semibold text-base sm:text-lg">Your details</h2><p className="muted text-xs sm:text-sm mt-0.5">Tell us who you are and who you are visiting.</p></div>
            <div className="grid sm:grid-cols-2 gap-3.5 sm:gap-4">
              {FIELDS.map(({name,label,type,Icon,max,auto,mode})=>
                <div key={name} className="min-w-0">
                  <label htmlFor={`reg-${name}`} className="block text-[13px] sm:text-sm font-medium text-slate-700">{label}</label>
                  <div className="relative mt-1.5">
                    <Icon size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"/>
                    <input id={`reg-${name}`} required name={name} type={type} inputMode={mode} autoComplete={auto} value={form[name]} onChange={change} onBlur={blur} maxLength={max}
                      aria-invalid={!!errors[name]} aria-describedby={errors[name]?`reg-${name}-err`:undefined}
                      className={`field block min-w-0 ${bad(errors[name])}`} style={{paddingLeft:40}}/>
                  </div>
                  <FieldError id={`reg-${name}-err`}>{errors[name]}</FieldError>
                </div>)}
            </div>
            <div className="min-w-0">
              <label htmlFor="reg-purpose" className="block text-[13px] sm:text-sm font-medium text-slate-700">
                <span className="flex justify-between items-end gap-2">Purpose of visit<span className="text-xs font-normal text-slate-400 shrink-0">{form.purpose.length}/500</span></span>
              </label>
              <textarea id="reg-purpose" required name="purpose" value={form.purpose} onChange={change} onBlur={blur} maxLength={500} placeholder="Briefly describe the reason for your visit"
                aria-invalid={!!errors.purpose} aria-describedby={errors.purpose?'reg-purpose-err':undefined}
                className={`field block mt-1.5 min-h-24 sm:min-h-28 resize-y ${bad(errors.purpose)}`}/>
              <FieldError id="reg-purpose-err">{errors.purpose}</FieldError>
            </div>
          </section>

          <section ref={photoRef} className="lg:col-span-2 min-w-0 p-4 min-[400px]:p-5 sm:p-8 lg:p-9 bg-blue-50/50 border-t lg:border-t-0 lg:border-l border-slate-100">
            <h2 className="font-semibold text-base sm:text-lg">Live photograph</h2>
            <p className="muted text-xs sm:text-sm mt-0.5">Face the camera in good light so your host can recognise you.</p>
            <div className="mt-3 sm:mt-4 mx-auto w-full max-w-sm lg:max-w-none"><CameraCapture onCapture={capture}/></div>
            <FieldError id="reg-photo-err">{errors.photo}</FieldError>
          </section>
        </div>

        <div className="p-4 min-[400px]:p-5 sm:p-8 lg:p-9 border-t border-slate-100 space-y-3.5 sm:space-y-4">
          {error&&<div role="alert" className="alert alert-error break-words"><AlertCircle size={18} className="shrink-0 mt-0.5"/><div className="min-w-0">{error}</div></div>}
          <button disabled={busy} className="btn btn-primary w-full !py-3 sm:!py-3.5 text-[15px] sm:text-base !px-4">
            {busy?<><Loader2 size={18} className="animate-spin"/> Submitting request…</>:<>Submit visitor request <ArrowUpRight size={18}/></>}
          </button>
          <p className="text-[11px] sm:text-xs muted text-center leading-relaxed">Your information and photograph will be used for visitor authorization and retained according to the organization’s policy.</p>
        </div>
      </form>

      <p className="text-center text-[13px] sm:text-sm muted mt-6 sm:mt-7">
        Staff or administrator? <Link to="/login" className="text-blue-700 font-semibold underline hover:text-blue-800">Admin sign in</Link>
      </p>
      <p className="text-center text-xs muted mt-2">Secure visitor registration</p>
    </div>
  </div>;
}