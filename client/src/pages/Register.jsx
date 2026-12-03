import {useState} from 'react';
import {Link,useNavigate} from 'react-router-dom';
import {AlertCircle,Building2,Check,Loader2,Phone,Send,ShieldCheck,User,UserRound} from 'lucide-react';
import CameraCapture from '../components/CameraCapture';
import api,{messageOf} from '../services/api';

const FIELDS=[
  {name:'fullName',label:'Full name',type:'text',Icon:User,max:100,auto:'name'},
  {name:'mobileNumber',label:'Mobile number',type:'tel',Icon:Phone,max:20,auto:'tel',mode:'tel'},
  {name:'organization',label:'Organization',type:'text',Icon:Building2,max:120,auto:'organization'},
  {name:'hostName',label:'Person you are visiting',type:'text',Icon:UserRound,max:100,auto:'off'}
];
const MIN={fullName:2,organization:2,hostName:2,purpose:3};
const NAMES={fullName:'full name',organization:'organization',hostName:'host name',purpose:'purpose of visit'};
const MOBILE=/^\+?[0-9 ()-]{7,20}$/;

function Step({n,done,label}){
  return <div className="flex items-center gap-2">
    <span className={`w-6 h-6 rounded-full grid place-items-center text-xs font-bold shrink-0 ${done?'bg-emerald-500 text-white':'bg-white text-slate-500 border border-slate-300'}`}>{done?<Check size={14} strokeWidth={3}/>:n}</span>
    <span className={`text-sm ${done?'text-slate-900 font-medium':'text-slate-500'}`}>{label}</span>
  </div>;
}

export default function Register(){
  const [form,setForm]=useState({fullName:'',mobileNumber:'',organization:'',purpose:'',hostName:''}),[photo,setPhoto]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const nav=useNavigate();
  const change=e=>setForm({...form,[e.target.name]:e.target.value});
  const detailsDone=Object.values(form).every(v=>v.trim());

  const submit=async e=>{
    e.preventDefault();setError('');
    for(const [k,min] of Object.entries(MIN)){if(form[k].trim().length<min){setError(`Please enter a valid ${NAMES[k]}.`);return;}}
    if(!MOBILE.test(form.mobileNumber.trim())){setError('Enter a valid mobile number (digits, spaces, + ( ) - only, 7–20 characters).');return;}
    if(!photo){setError('Please capture a live photograph.');return;}
    setBusy(true);
    try{
      const blob=await(await fetch(photo)).blob(),fd=new FormData();
      Object.entries(form).forEach(([k,v])=>fd.append(k,v));
      fd.append('photo',blob,'visitor.jpg');
      const {data}=await api.post('/public/visits',fd);
      nav(`/status/${data.trackingToken}`,{state:{newVisit:true}});
    }catch(err){setError(messageOf(err));}finally{setBusy(false);}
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

      <form onSubmit={submit} className="panel overflow-hidden">
        <div className="grid lg:grid-cols-5">
          <section className="lg:col-span-3 p-5 sm:p-8 space-y-5">
            <div><h2 className="font-semibold text-lg">Your details</h2><p className="muted text-sm mt-0.5">Tell us who you are and who you are visiting.</p></div>
            <div className="grid sm:grid-cols-2 gap-4">
              {FIELDS.map(({name,label,type,Icon,max,auto,mode})=>
                <label key={name} className="block text-sm font-medium text-slate-700">{label}
                  <div className="relative mt-1.5">
                    <Icon size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"/>
                    <input required name={name} type={type} inputMode={mode} autoComplete={auto} value={form[name]} onChange={change} maxLength={max} className="field block" style={{paddingLeft:40}}/>
                  </div>
                </label>)}
            </div>
            <label className="block text-sm font-medium text-slate-700">
              <span className="flex justify-between items-end">Purpose of visit<span className="text-xs font-normal text-slate-400">{form.purpose.length}/500</span></span>
              <textarea required name="purpose" value={form.purpose} onChange={change} maxLength={500} placeholder="Briefly describe the reason for your visit" className="field block mt-1.5 min-h-28 resize-y"/>
            </label>
          </section>

          <section className="lg:col-span-2 p-5 sm:p-8 bg-slate-50 border-t lg:border-t-0 lg:border-l border-slate-100">
            <h2 className="font-semibold text-lg">Live photograph</h2>
            <p className="muted text-sm mt-0.5">Face the camera in good light so your host can recognise you.</p>
            <div className="mt-4"><CameraCapture onCapture={setPhoto}/></div>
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

      <p className="text-center text-xs muted mt-6">Secure visitor registration · <Link to="/login" className="underline hover:text-slate-700">Staff sign in</Link></p>
    </div>
  </div>;
}