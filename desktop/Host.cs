using System;
using System.IO;
using System.Drawing;
using System.Reflection;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

[assembly: AssemblyVersion("1.0.0.0")]
[assembly: AssemblyProduct("برنامه‌ریز")]
partial class Planner : Form {
    readonly WebView2 web=new WebView2();
    readonly NotifyIcon tray=new NotifyIcon();
    readonly System.Windows.Forms.Timer pulse=new System.Windows.Forms.Timer();
    Database db;
    long alarm;
    readonly System.Media.SoundPlayer bell=new System.Media.SoundPlayer(Assembly.GetExecutingAssembly().GetManifestResourceStream("chime"));
    void Chime(){
        #if QA
        bell.Load();chimes++;
#endif
        try{PlayBell();}catch{System.Media.SystemSounds.Exclamation.Play();}
    }
    void Ring(long when) {
        if(when==0 || alarm!=when)return;
        alarm=0;
        Chime();
        Send("ring");
    }
    bool exiting,ready,waiting,loadFailed,upgrade;
    string folder;
    CoreWebView2 core { get {return web.CoreWebView2;} }
    const string NameFa="برنامه‌ریز";
    internal Planner(string dir, EventWaitHandle wake) {
        folder=dir;
        Text="Barnameh  ·  "+NameFa+"  ·  "+Launcher.Version;
        Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        StartPosition=FormStartPosition.CenterScreen;
        var area=Screen.PrimaryScreen.WorkingArea;
        MinimumSize=new Size(Math.Min(area.Width,780),Math.Min(area.Height,540));
        Size=new Size(Math.Min(area.Width,1380),Math.Min(area.Height,900));
        if(area.Width<1400 || area.Height<900) WindowState=FormWindowState.Maximized;
        web.Dock=DockStyle.Fill;
        Controls.Add(web);
        tray.Icon=Icon;
        tray.Text=Text;
        var menu=new ContextMenuStrip{RightToLeft=RightToLeft.Yes};
        menu.Items.Add("باز کردن برنامه‌ریز",null,(s,e)=>RestoreWindow());
        menu.Items.Add("خروج کامل",null,(s,e)=>Quit());
        tray.ContextMenuStrip=menu;
        tray.DoubleClick+=(s,e)=>RestoreWindow();
        tray.BalloonTipClicked+=(s,e)=>RestoreWindow();
        int n=0;
        pulse.Interval=500;
        pulse.Tick+=(s,e)=>{
            if(wake.WaitOne(0)) RestoreWindow();
            if(alarm>0 && DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()>=alarm)Ring(alarm);
            if(++n%20==0 && ready){Send("pulse");Scheduled();}
        };
        pulse.Start();
#if QA
        Opacity=0; ShowInTaskbar=false;
        BeginTest();
#endif
        Shown+=Boot;
    }
    void RestoreWindow(){
        Show();
        if(WindowState==FormWindowState.Minimized) WindowState=FormWindowState.Normal;
        Activate();web.Focus();
    }
    void Quit(){
        if(!ready){ExitNow();return;}
        if(waiting)return;
        waiting=true;
        Send("quit");
        var timeout=new System.Windows.Forms.Timer{Interval=5000};
        timeout.Tick+=(s,e)=>{
            timeout.Dispose();
            if(waiting) {
                waiting=false;RestoreWindow();
                if(MessageBox.Show("پاسخی دریافت نشد. ممکن است آخرین تغییرات ثبت نشده باشد. خارج می‌شوی؟",NameFa,MessageBoxButtons.YesNo)==DialogResult.Yes)ExitNow();
            }
        };
        timeout.Start();
    }
    void ExitNow(){exiting=true;Close();}
    protected override void OnFormClosing(FormClosingEventArgs e) {
        if(!exiting && ready && e.CloseReason==CloseReason.UserClosing){e.Cancel=true;Hide();return;}
        if(hot)HotKey(false);pulse.Stop();tray.Visible=false;
        base.OnFormClosing(e);
    }
    protected override void Dispose(bool disposing){
        if(disposing){if(widget!=null)widget.Dispose();if(mini!=null)mini.Dispose();pulse.Dispose();tray.Dispose();bell.Dispose();if(db!=null)db.Dispose();}
        base.Dispose(disposing);
    }
    async void Boot(object sender,EventArgs args){
        try {
            Directory.CreateDirectory(folder);
            db=new Database(folder);
#if QA
            if(folder.EndsWith("-upgrade") && db.Read()!=null && db.Read().Contains("تست زنگ")){
                var input=db.Read();
                if(input.Contains("1234567890123"))db.Save(input.Replace("1234567890123", DateTimeOffset.UtcNow.ToUnixTimeMilliseconds().ToString()));
            }
#endif
            var env=await CoreWebView2Environment.CreateAsync(null,Path.Combine(folder,"WebView"));
            await web.EnsureCoreWebView2Async(env);
            if(IsDisposed)return;
            core.Settings.AreDevToolsEnabled=false;
            core.Settings.AreDefaultContextMenusEnabled=false;
            core.Settings.AreBrowserAcceleratorKeysEnabled=false;
            core.Settings.IsStatusBarEnabled=false;
            core.Settings.AreHostObjectsAllowed=false;
            core.Settings.IsZoomControlEnabled=false;
            bool once=false;
#if QA
            core.NavigationStarting+=(s,e)=>Trace("Nav "+e.Uri.Substring(0,Math.Min(45,e.Uri.Length)));
            core.NavigationCompleted+=async(s,e)=>Trace("Done "+e.IsSuccess+" "+e.WebErrorStatus+" "+await core.ExecuteScriptAsync("location.href.slice(0,40)+' '+document.body.innerText.slice(0,100)"));
            core.WebMessageReceived+=(s,e)=>Trace("Message "+e.Source.Substring(0,Math.Min(45,e.Source.Length)));
#endif
            core.NavigationStarting+=(s,e)=>{e.Cancel=once || !(e.Uri=="about:blank" || e.Uri.StartsWith("data:text/html"));once=true;};
            core.NewWindowRequested+=(s,e)=>e.Handled=true;
            core.PermissionRequested+=(s,e)=>e.State=CoreWebView2PermissionState.Deny;
            core.ProcessFailed+=(s,e)=>{
                if(e.ProcessFailedKind==CoreWebView2ProcessFailedKind.RenderProcessExited || e.ProcessFailedKind==CoreWebView2ProcessFailedKind.BrowserProcessExited)
                    Fail("نمایشگر برنامه بسته شد. برنامه را دوباره اجرا کن.");
            };
            core.WebMessageReceived+=Message;
            using(var reader=new StreamReader(Assembly.GetExecutingAssembly().GetManifestResourceStream("ui")))
                core.NavigateToString(reader.ReadToEnd());
            var watchdog=new System.Windows.Forms.Timer{Interval=15000};
            watchdog.Tick+=(s,e)=>{watchdog.Dispose();if(!ready)Fail("رابط برنامه بارگذاری نشد.");};
            watchdog.Start();
        } catch(Exception e){Fail(e.Message);}
    }
    void Fail(string error){
        if(loadFailed||IsDisposed)return;
        loadFailed=true;
#if QA
        TestEnd("FAIL "+error);
#else
        MessageBox.Show("اجرای برنامه متوقف شد. فایل داده را نگه دار.\n"+folder+"\n"+error,NameFa,MessageBoxButtons.OK,MessageBoxIcon.Error);
        ExitNow();
#endif
    }
    void Send(string msg){if(!IsDisposed && core!=null)core.PostWebMessageAsString(msg);}
    void Message(object sender,CoreWebView2WebMessageReceivedEventArgs args){
        if(args.Source!="about:blank")return;
        string m=args.TryGetWebMessageAsString();
        if(m=="load" && !ready){
            try {
                string raw=db.Read();
                upgrade=raw!=null && (raw.StartsWith("{\"version\":11,") || raw.StartsWith("{\"version\":10,") || raw.StartsWith("{\"version\":1,") || raw.StartsWith("{\"version\":2,") || raw.StartsWith("{\"version\":3,") || raw.StartsWith("{\"version\":4,") || raw.StartsWith("{\"version\":5,") || raw.StartsWith("{\"version\":6,") || raw.StartsWith("{\"version\":7,") || raw.StartsWith("{\"version\":8,") || raw.StartsWith("{\"version\":9,"));
                Send("data:"+(raw??"null"));
            }
            catch(Exception e){Fail(e.Message);}
        } else if(m=="invalid"){Fail("ساختار اطلاعات قابل خواندن نیست.");}
        else if(m=="ready" && !ready) {
            ready=true;
            LoadOptions();
#if QA
            TestPage();
#else
            tray.Visible=true;
#endif
        } else if(!ready)return;
        else if(m.StartsWith("save:")){
            try {
                if(upgrade){
                    db.Backup(Path.Combine(folder,"Backups"),"Before-1.0-");
                    upgrade=false;
                }
                db.Save(m.Substring(5));Send("saved");
            }
            catch(Exception){Send("failed");}
        } else if(m=="backup"){
            try {db.Backup(Path.Combine(folder,"Backups"));Send("backup-ok");}
            catch(Exception){Send("backup-failed");}
         } else if(m=="pick-file"){
            BeginInvoke((Action)(()=>{
                using(var picker=new OpenFileDialog{Title="انتخاب فایل مرتبط با کار",RestoreDirectory=true,CheckFileExists=true}){
                    if(picker.ShowDialog(this)==DialogResult.OK)Send("file:"+picker.FileName);
                }
            }));
        } else if(m=="quit") Quit();
        else if(m=="flushed" && waiting){
#if !QA
            Reminder.ExitSchedule(db.Read());
#endif
            ExitNow();
        }
        else if(m=="blocked" && waiting) {
            waiting=false;RestoreWindow();
            if(MessageBox.Show("آخرین تغییرات ذخیره نشد. بدون ذخیره خارج می‌شوی؟",NameFa,MessageBoxButtons.YesNo,MessageBoxIcon.Warning,MessageBoxDefaultButton.Button2)==DialogResult.Yes)ExitNow();
        }
        else if(m=="desk:restore")BeginInvoke((Action)(()=>DesktopMessage("restore")));
        else if(m.StartsWith("desk:"))DesktopMessage(m.Substring(5));
        else if(m.StartsWith("alarm:"))long.TryParse(m.Substring(6),out alarm);
        else if(m.StartsWith("ring:")){long due;if(long.TryParse(m.Substring(5),out due))Ring(due);}
        else if(m.StartsWith("mini:"))Mini(m.Substring(5));
        else if(m.StartsWith("sound:"))SoundSettings(m.Substring(6));
        else if(m.StartsWith("sample:")){int v=volume,t=tone;SoundSettings(m.Substring(7));Chime();volume=v;tone=t;}
        else if(m=="preview")Chime();
        else if(m.StartsWith("alert:")){
#if QA
            Trace("Task alert "+m);alertCount++;
#endif
            tray.ShowBalloonTip(8000,NameFa,m.Substring(6,Math.Min(200,m.Length-6)),ToolTipIcon.Info);
        }
    }
}


