using System;
using System.IO;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;

partial class Planner {
    int chimes,alertCount;
    void Trace(string s){File.AppendAllText(Path.Combine(folder,"events.log"),s+Environment.NewLine);}
    void BeginTest(){
        Directory.CreateDirectory(folder);
        var timer=new System.Windows.Forms.Timer{Interval=40000};
        timer.Tick+=(s,e)=>{timer.Stop();TestEnd("FAIL timed out");};
        timer.Start();
    }
    void TestEnd(string message){
        File.AppendAllText(Path.Combine(folder,"test.txt"),message+Environment.NewLine);
        Environment.ExitCode=message.StartsWith("PASS")?0:1;
        BeginInvoke((Action)ExitNow);
    }
    async void TestPage(){
        try{
            await Task.Delay(750);
            var prior=db.Read();
            if(prior!=null && prior.Contains("\"tasks\":[]") && prior.Contains("\"logs\":[]"))prior=null;
            bool ringing=prior!=null && prior.Contains("\"origin\":") && prior.Contains("تست زنگ");
            var probe=await core.ExecuteScriptAsync("document.querySelector('.quick input')!==null");
            if(probe!="true") throw new Exception(await core.ExecuteScriptAsync("document.body.innerText.slice(0,200)"));
            if(prior==null){
                await core.ExecuteScriptAsync(@"(()=>{
                 const field=document.querySelector('.quick input')
                 Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(field,'آزمایش ماندگاری')
                 field.dispatchEvent(new Event('input',{bubbles:true}))
                })()");
                await Task.Delay(80);
                await core.ExecuteScriptAsync("document.querySelector('form.quick').requestSubmit()");
                await Task.Delay(700);
            }
            if(!(db.Read()??"").Contains("آزمایش ماندگاری")) throw new Exception("Missing task in SQLite");
            if(await core.ExecuteScriptAsync(@"document.querySelector('.task strong')?.textContent==='آزمایش ماندگاری' && document.documentElement.dataset.density==='2' && document.querySelector('.sync.saved')!==null")!="true")throw new Exception("UI did not restore saved task or density");
            using(var f=File.Create(Path.Combine(folder,"native.png")))await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,f);
            if(!ringing){
                await core.ExecuteScriptAsync("document.querySelectorAll('nav button')[2].click()");
                await Task.Delay(350);
                if(await core.ExecuteScriptAsync("document.querySelectorAll('.calDesk .capacity').length")!="7")throw new Exception("Calendar missing");
                if(prior==null){
                    await core.ExecuteScriptAsync("document.querySelector('[data-slot=\"1-20\"]').click()");
                    await Task.Delay(150);
                    await core.ExecuteScriptAsync("document.querySelectorAll('.blockForm input[type=radio]')[2].click()");
                    await Task.Delay(150);
                    await core.ExecuteScriptAsync(@"(()=>{
                        const field=document.querySelector('.blockForm input[placeholder]')
                        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(field,'رزرو آزمایشی')
                        field.dispatchEvent(new Event('input',{bubbles:true}))
                    })()");
                    await Task.Delay(150);
                    await core.ExecuteScriptAsync("document.querySelector('.blockForm').requestSubmit()");
                    await Task.Delay(550);
                }
                if(folder.EndsWith("-fresh") && (!db.Read().Contains("رزرو آزمایشی") || await core.ExecuteScriptAsync("document.querySelector('.k-sched__event')?.textContent.includes('رزرو آزمایشی')")!="true"))throw new Exception("Missing reservation");
                using(var f=File.Create(Path.Combine(folder,"native-calendar.png")))await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,f);
                Trace("Windows calendar loaded and rendered");
                await core.ExecuteScriptAsync("document.querySelectorAll('nav button')[6].click()");
                await Task.Delay(300);
                if(prior==null){
                    await core.ExecuteScriptAsync(@"(()=>{
                        const field=document.querySelector('.taskHub .quick input')
                        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(field,'فکر تازه')
                        field.dispatchEvent(new Event('input',{bubbles:true}))
                    })()");
                    await Task.Delay(120);
                    await core.ExecuteScriptAsync("document.querySelector('.taskHub form.quick').requestSubmit()");
                    await Task.Delay(480);
                }
                if(folder.EndsWith("-fresh") && (!db.Read().Contains("فکر تازه") || await core.ExecuteScriptAsync("document.querySelector('.hubRow strong')?.textContent==='فکر تازه'")!="true"))throw new Exception("Missing inbox entry");
                Trace("Windows inbox verified");
                await core.ExecuteScriptAsync("document.querySelectorAll('nav button')[7].click()");
                await Task.Delay(320);
                await core.ExecuteScriptAsync("document.querySelectorAll('.orgHead input[type=radio]')[1].click()");
                await Task.Delay(350);
                if(await core.ExecuteScriptAsync("document.querySelectorAll('.quadrant').length")!="5")throw new Exception("Matrix missing");
                Trace("Windows matrix verified");
                await core.ExecuteScriptAsync("document.querySelectorAll('nav button')[3].click()");
                await Task.Delay(350);
                if(await core.ExecuteScriptAsync("document.querySelector('.studioGrid .journal')!==null")!="true")throw new Exception("Journal missing");
                await core.ExecuteScriptAsync("Array.from(document.querySelectorAll('.focus button')).find(b=>b.textContent.includes('شروع تمرکز')).click()");
                await Task.Delay(250);
                await core.ExecuteScriptAsync("document.querySelector('[title=\"تایمر شناور\"]').click()");
                await Task.Delay(350);
                if(mini==null||!mini.TopMost||!miniPause.Enabled||miniClock.Text.Length<5)throw new Exception("Mini timer failed");
                miniPause.PerformClick();
                await Task.Delay(350);
                if(miniPause.Text!="ادامه")throw new Exception("Mini pause failed");
                await core.ExecuteScriptAsync("Array.from(document.querySelectorAll('.focus button')).find(b=>b.textContent.includes('پایان و ثبت')).click()");
                await Task.Delay(400);
                if(mini.Visible)throw new Exception("Mini still open");
                Trace("Windows focus and mini pause verified");
                await core.ExecuteScriptAsync("document.querySelectorAll('nav button')[4].click()");
                await Task.Delay(350);
                if(await core.ExecuteScriptAsync("document.querySelectorAll('.analytics .reportPlot button').length===7 && document.querySelectorAll('.statTile').length===4")!="true")throw new Exception("Analytics missing");
                await core.ExecuteScriptAsync("document.querySelector('.goalCaption').click()");
                await Task.Delay(250);
                if(await core.ExecuteScriptAsync("document.querySelectorAll('.dailyStats button').length")!="7")throw new Exception("Daily report missing");
                await core.ExecuteScriptAsync("document.querySelector('dialog header button').click()");
                Trace("Windows analytics verified");
                await Task.Delay(180);
                await core.ExecuteScriptAsync("Array.from(document.querySelectorAll('.analytics .title button')).find(b=>b.textContent.includes('گزارش شخصی')).click()");
                await Task.Delay(250);
                if(await core.ExecuteScriptAsync("document.querySelectorAll('.reviewGrid>div').length===4&&!!document.querySelector('.xpPanel')")!="true")throw new Exception("Personal review or XP missing");
                await core.ExecuteScriptAsync("document.querySelector('dialog header button').click()");
                Trace("Windows 1.0 report and XP verified");
                await Task.Delay(150);
                await core.ExecuteScriptAsync("document.querySelectorAll('nav button')[8].click()");
                await Task.Delay(350);
                if(await core.ExecuteScriptAsync("!!document.querySelector('.habitDesk')")!="true")throw new Exception("Habits missing");
                Trace("Windows habits verified");
                if(folder.EndsWith("-fresh")) {
                    DesktopMessage("widget");
                    await Task.Delay(500);
                    if(widget==null||!widget.Visible||todayRows.Items.Count==0)throw new Exception("Today widget failed");
                    DesktopMessage("theme:1#2067c5");
                    if(widget.BackColor.R!=25||mini.BackColor.R!=25||miniPause.BackColor.B!=197)throw new Exception("Native theme mismatch");
                    DesktopMessage("theme:0#5856d6");
                    if(widget.BackColor.R!=255||mini.BackColor.R!=255)throw new Exception("Light theme mismatch");
                    Trace("Native themes and accent verified");
                    DesktopMessage("widget");
                    Send("action:quick");
                    await Task.Delay(350);
                    if(await core.ExecuteScriptAsync("document.querySelector('dialog h2')?.textContent==='ثبت سریع کار'")!="true")throw new Exception("Capture failed");
                    await core.ExecuteScriptAsync("document.querySelector('dialog header button').click()");
                    await Task.Delay(250);
                    lastCopy=DateTime.MinValue;
                    DesktopMessage("1");DesktopMessage("0");
                    var snapshots=Directory.GetFiles(Copies,"Auto-*.sqlite3");
                    if(snapshots.Length==0)throw new Exception("Missing scheduled backup");
                    Array.Sort(snapshots);
                    await core.ExecuteScriptAsync("document.querySelector('.sync').click()");
                    await Task.Delay(250);
                    ReadCopy(snapshots[snapshots.Length-1]);
                    await Task.Delay(300);
                    if(await core.ExecuteScriptAsync("!!document.querySelector('.restoreNote')")!="true")throw new Exception("Missing preview");
                    await core.ExecuteScriptAsync("document.querySelector('.restoreNote button:last-child').click()");
                    await Task.Delay(550);
                    if(Directory.GetFiles(Copies,"BeforeRestore-*.sqlite3").Length==0||await core.ExecuteScriptAsync("!!document.querySelector('.quick input')")!="true")throw new Exception("Restore failed");
                    Trace("Native widget, capture, scheduled backup, restore and rollback snapshot verified");
                    string stress=Path.Combine(folder,"LoadTest");
                    Directory.CreateDirectory(stress);
                    var sample=await core.ExecuteScriptAsync(@"(()=>{
                       const q=Array.from({length:5000},(_,i)=>({id:i+1,title:'کار '+i,p:i%150,day:'2026-12-22',time:'',status:i%4}));
                       return {tasks:q,logs:q.slice(0,3000).map(t=>({title:t.title,day:t.day,secs:1500,type:0})),projects:q.slice(0,150).map(t=>t.title)}
                    })()");
                    if(sample.Length<400000)throw new Exception("Synthetic test data missing");
                    using(var load=new Database(stress)){load.Save(sample);load.Backup(Path.Combine(stress,"Backups"));}
                    using(var check=new Database(stress))if(check.Read()!=sample)throw new Exception("SQLite load test failed");
                    Trace("SQLite 5000 tasks, 150 projects, 3000 sessions readback verified");
                }
            }
            if(ringing){
                Hide();
                await Task.Delay(4800);
                if(chimes!=1 || !db.Read().Contains("\"finished\":"))throw new Exception("Alarm did not settle once");
                Trace("Native alarm while hidden, single playback and persisted overtime");
                if(Directory.GetFiles(Path.Combine(folder,"Backups"),"*.sqlite3").Length<1)throw new Exception("Missing upgrade backup");
            }
            if(prior!=null){
                string copies=Path.Combine(folder,"Backups");
                db.Backup(copies);
                string restore=Path.Combine(folder,"restore-"+Guid.NewGuid().ToString("N"));
                Directory.CreateDirectory(restore);
                var files=Directory.GetFiles(copies,"*.sqlite3");
                Array.Sort(files);
                File.Copy(files[files.Length-1],Path.Combine(restore,"planner.sqlite3"));
                using(var copy=new Database(restore))if(copy.Read()!=db.Read())throw new Exception("Backup failed verification");
            }
            string original=db.Read();
            for(int i=0;i<2;i++){
                if(i==1)Hide();
                string fixture=original.Replace("\"tasks\":[","\"tasks\":[{\"id\":912855,\"day\":\"2021-01-01\",\"title\":\"Reminder probe\",\"time\":\"11:00\",\"remind\":true,\"p\":0,\"pr\":0,\"status\":0,\"mins\":15,\"tag\":\"\",\"note\":\"\"},");
                int before=alertCount;
                Send("restored:"+fixture);
                await Task.Delay(480);
                Send("pulse");
                await Task.Delay(580);
                if(alertCount!=before+1||!db.Read().Contains("waitingAlert"))throw new Exception("Task reminder failed "+i);
            }
            Send("restored:"+original);
            await Task.Delay(600);
            Trace("Open and hidden task reminders verified");
            Hide();
            RestoreWindow();
            TestEnd(prior==null?"PASS first launch, saved task":"PASS restart, restored from SQLite, verified backup by opening a separate copy");
        }catch(Exception e){TestEnd("FAIL "+e);}
    }
}


