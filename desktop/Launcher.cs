using System;
using System.IO;
using System.Reflection;
using System.Threading;
using System.Windows.Forms;
using System.Runtime.CompilerServices;
using Microsoft.Web.WebView2.Core;

static class Launcher {
    static readonly Assembly ThisApp=Assembly.GetExecutingAssembly();
    internal static readonly string Version=ThisApp.GetName().Version.ToString(3);
    static byte[] Embedded(string name){
        using(var stream=ThisApp.GetManifestResourceStream(name))
        using(var data=new MemoryStream()){
            stream.CopyTo(data);
            return data.ToArray();
        }
    }
    static Assembly Resolve(object sender,ResolveEventArgs e){
        string name=new AssemblyName(e.Name).Name;
        if(name!="Microsoft.Web.WebView2.Core" && name!="Microsoft.Web.WebView2.WinForms")return null;
        return Assembly.Load(Embedded(name+".dll"));
    }
    // Keep references to the WebView2 assemblies outside the entry point until resolution is registered.
    [MethodImpl(MethodImplOptions.NoInlining)]
    static void Run(string dir,EventWaitHandle wake){
        string runtime=Path.Combine(dir,"Runtime",Version);
        Directory.CreateDirectory(runtime);
        string file=Path.Combine(runtime,"WebView2Loader.dll");
        byte[] loader=Embedded("WebView2Loader.dll");
        if(!File.Exists(file) || !System.Linq.Enumerable.SequenceEqual(File.ReadAllBytes(file),loader))
            File.WriteAllBytes(file,loader);
        CoreWebView2Environment.SetLoaderDllFolderPath(runtime);
        using(var app=new Planner(dir,wake))Application.Run(app);
    }
    [STAThread] static void Main(string[] args){
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        AppDomain.CurrentDomain.AssemblyResolve+=Resolve;
        string dir=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Barnameh");
        string id=@"Local\Barnameh.1";
#if QA
        dir=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"qa-profile"+(args.Length==1 && args[0]=="fresh"?"-fresh":args.Length==1 && args[0]=="upgrade"?"-upgrade":""));
        id+=".QA";
        if(args.Length>0 && args[0].StartsWith("--"))dir=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"qa-schedule");
        if(args.Length==1&&args[0]=="--probe"){try{Reminder.Probe(dir);}catch(Exception e){File.WriteAllText(Path.Combine(dir,"error.log"),e.ToString());Environment.ExitCode=1;}return;}
#endif
        if(args.Length==2&&args[0]=="--reminder"){
            try{using(var guard=Mutex.OpenExisting(id)){return;}}
            catch(WaitHandleCannotBeOpenedException){try{Reminder.Wake(dir,args[1]);}catch{}}
            return;
        }
        string title="برنامه‌ریز "+Version;
        string signal=id+".wake."+Version;
        try{
            while(true){
                bool first;
                using(var mutex=new Mutex(true,id,out first)){
                    if(first){
                        using(var wake=new EventWaitHandle(false,EventResetMode.AutoReset,signal))Run(dir,wake);
                        return;
                    }
                    EventWaitHandle existing;
                    if(EventWaitHandle.TryOpenExisting(signal,out existing)){
                        using(existing)existing.Set();
                        return;
                    }
                }
                // Release our handle before retrying so a previous instance can finish shutting down.
                if(MessageBox.Show("نسخهٔ دیگری از برنامه‌ریز هنوز باز است.\nاز منوی آیکن کنار ساعت ویندوز «خروج کامل» را انتخاب کن و سپس «تلاش دوباره» (Retry) را بزن.",title,MessageBoxButtons.RetryCancel,MessageBoxIcon.Information,MessageBoxDefaultButton.Button1,MessageBoxOptions.RtlReading|MessageBoxOptions.RightAlign)!=DialogResult.Retry)return;
            }
        }catch(Exception e){
            MessageBox.Show("اجرای برنامه‌ریز ممکن نشد.\n"+e.GetBaseException().Message,title,MessageBoxButtons.OK,MessageBoxIcon.Error);
        }
    }
}
