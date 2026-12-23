using System;
using System.IO;
using System.Linq;
using System.Windows.Forms;
using System.Drawing;
using System.Web.Script.Serialization;
using System.Security.Principal;
using System.Globalization;

// Only a timestamp is passed to the scheduler. Titles stay in SQLite.
internal static class Reminder {
    public class Item { public long at {get;set;} public string title {get;set;} }
    public class State { public Item[] reminders {get;set;} public bool offlineAlerts {get;set;} }
#if QA
    static string Name {get{return "Barnameh-QA100-"+WindowsIdentity.GetCurrent().User.Value;}}
    public static void Probe(string dir){
        Directory.CreateDirectory(dir);
        var now=DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();
        var data=new State{offlineAlerts=true,reminders=new[]{new Item{at=now+18000,title="آزمایش یادآور برنامه‌ریز"}}};
        using(var db=new Database(dir))db.Save(new JavaScriptSerializer().Serialize(data));
        Arm(data,now);
    }
#else
    static string Name { get {return "Barnameh-1.0-"+WindowsIdentity.GetCurrent().User.Value;} }
#endif
    static State Load(string raw){
        return new JavaScriptSerializer{MaxJsonLength=int.MaxValue}.Deserialize<State>(raw)??new State();
    }
    static void Arm(State data,long now){
        Item next=(data.reminders??new Item[0]).FirstOrDefault(x=>x.at>now);
        if(next==null||!data.offlineAlerts)return;
        dynamic svc=Activator.CreateInstance(Type.GetTypeFromProgID("Schedule.Service"));
        svc.Connect();
        dynamic task=svc.NewTask(0);
        task.RegistrationInfo.Description="Barnameh task reminder";
        task.Settings.StartWhenAvailable=true;
        task.Settings.DisallowStartIfOnBatteries=false;
        task.Settings.StopIfGoingOnBatteries=false;
        task.Settings.ExecutionTimeLimit="PT1M";
        task.Settings.DeleteExpiredTaskAfter="PT1H";
        var due=DateTimeOffset.FromUnixTimeMilliseconds(Math.Max(next.at,DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()+4000));
        dynamic trigger=task.Triggers.Create(1);
        trigger.StartBoundary=due.UtcDateTime.ToString("yyyy-MM-dd'T'HH:mm:ss'Z'",CultureInfo.InvariantCulture);
        trigger.EndBoundary=due.UtcDateTime
#if QA
            .AddMinutes(2)
#else
            .AddDays(7)
#endif
            .ToString("yyyy-MM-dd'T'HH:mm:ss'Z'",CultureInfo.InvariantCulture);
        dynamic action=task.Actions.Create(0);
        action.Path=Application.ExecutablePath;
        action.Arguments="--reminder "+next.at.ToString(CultureInfo.InvariantCulture);
        svc.GetFolder("\\").RegisterTaskDefinition(Name,task,6,WindowsIdentity.GetCurrent().Name,null,3);
    }
    public static void ExitSchedule(string raw){
        try{
            var data=Load(raw);
            if(data.offlineAlerts)Arm(data,DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()-10000);
        }catch{MessageBox.Show("ثبت یادآور ویندوز انجام نشد. یادآورهای گذشته در اجرای بعدی بررسی می‌شوند.");}
    }
    public static void Wake(string dir,string token){
        long expected;
        if(!long.TryParse(token,out expected)||!File.Exists(Path.Combine(dir,"planner.sqlite3")))return;
        string raw;
        using(var db=new Database(dir))raw=db.Read();
        var data=Load(raw);
        if(!data.offlineAlerts||data.reminders==null||!data.reminders.Any(x=>x.at==expected))return;
        long now=Math.Max(expected,DateTimeOffset.UtcNow.ToUnixTimeMilliseconds());
        string text=string.Join("، ",data.reminders.Where(x=>x.at>=expected&&x.at<=now).Select(x=>x.title).Distinct().Take(5));
        try{Arm(data,now);}catch{text+=" · زمان‌بندی بعدی ناموفق بود";}
        using(var icon=new NotifyIcon{Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath),Visible=true})
        using(var timeout=new Timer{Interval=12000}){
            icon.ShowBalloonTip(9000,"برنامه‌ریز",text.Substring(0,Math.Min(220,text.Length)),ToolTipIcon.Info);
#if QA
            File.AppendAllText(Path.Combine(dir,"wake.log"),DateTime.Now.ToString()+" balloon requested");
#endif
            timeout.Tick+=(s,e)=>Application.ExitThread();
            timeout.Start();Application.Run();
        }
    }
}
