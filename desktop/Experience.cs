using System;
using System.IO;
using System.Linq;
using System.Drawing;
using System.Windows.Forms;
using System.Web.Script.Serialization;
using System.Runtime.InteropServices;
using Microsoft.Win32;

partial class Planner {
    [DllImport("user32.dll")] static extern bool RegisterHotKey(IntPtr hwnd,int id,uint mods,uint key);
    [DllImport("user32.dll")] static extern bool UnregisterHotKey(IntPtr hwnd,int id);
    const int Shortcut=907;
    const string RunKey=@"Software\Microsoft\Windows\CurrentVersion\Run";
    const string RunName="Barnameh";
    bool hot,widgetOn;
    int interval;
    DateTime lastCopy=DateTime.MinValue,nextCheck=DateTime.MinValue;
    string backupError="";
    string SettingsFile {get{return Path.Combine(folder,"desktop-options.txt");}}
    string Copies {get{return Path.Combine(folder,"Backups");}}
    readonly JavaScriptSerializer json=new JavaScriptSerializer{MaxJsonLength=32000000};
    Form widget;
    Label todayTitle;
    ListBox todayRows;
    string[] rowIds=new string[0];
    bool AutoStart(){
#if QA
        return false;
#else
        using(var k=Registry.CurrentUser.OpenSubKey(RunKey))
            return k!=null && (k.GetValue(RunName) as string)=="\""+Application.ExecutablePath+"\"";
#endif
    }
    void Startup(bool on){
#if !QA
        using(var k=Registry.CurrentUser.CreateSubKey(RunKey)){
            if(on)k.SetValue(RunName,"\""+Application.ExecutablePath+"\"");
            else if(AutoStart())k.DeleteValue(RunName,false);
        }
#endif
    }
    void HotKey(bool on){
        if(hot==on)return;
        if(!on){UnregisterHotKey(Handle,Shortcut);hot=false;return;}
#if !QA
        hot=RegisterHotKey(Handle,Shortcut,0x4003,(uint)Keys.Space);
        if(!hot)throw new IOException("میان‌بر در دسترس نیست.");
#endif
    }
    void LoadOptions(){
        try{
            if(!File.Exists(SettingsFile))return;
            var parts=File.ReadAllLines(SettingsFile);
            if(parts.Length<3)return;
            interval=parts[0]=="1"?1:parts[0]=="7"?7:0;
            widgetOn=parts[1]=="1";
            if(Directory.Exists(Copies))
                lastCopy=Directory.GetFiles(Copies,"Auto-*.sqlite3").Select(File.GetLastWriteTimeUtc).DefaultIfEmpty(DateTime.MinValue).Max();
            HotKey(parts[2]=="1");
        }catch{backupError="برخی تنظیمات دسکتاپ فعال نشد. دسترسی به میان‌بر را بررسی کن.";}
    }
    void Persist(){
        File.WriteAllLines(SettingsFile,new[]{interval.ToString(),widgetOn?"1":"0",hot?"1":"0"});
    }
    void Options(string message){
        bool startup=false;
        try{startup=AutoStart();}catch{message="وضعیت شروع خودکار خوانده نشد.";}
        Send("desk:"+json.Serialize(new{startup,hot,widget=widgetOn,interval,message,last=lastCopy==DateTime.MinValue?0:new DateTimeOffset(lastCopy).ToUnixTimeMilliseconds()}));
    }
    void Scheduled(){
        if(interval==0||!ready||DateTime.UtcNow<nextCheck)return;
        nextCheck=DateTime.UtcNow.AddMinutes(2);
        if((DateTime.UtcNow-lastCopy).TotalDays<interval)return;
        try{
            if(db.Read()==null)return;
            db.Backup(Copies,"Auto-");
            lastCopy=DateTime.UtcNow;
            backupError="";
            Options("");
        }catch{backupError="پشتیبان خودکار ذخیره نشد. فضای دیسک را بررسی کن.";Options(backupError);}
    }
    bool night;
    Color accent=Color.FromArgb(88,86,214);
    void StylePanel(Form panel){
        if(panel==null||panel.IsDisposed)return;
        panel.BackColor=night?Color.FromArgb(25,26,30):Color.White;
        panel.ForeColor=night?Color.FromArgb(241,242,245):Color.FromArgb(25,27,35);
        foreach(Control item in panel.Controls){
            if(item is Button){
                item.BackColor=accent;
                item.ForeColor=Color.White;
                item.Cursor=Cursors.Hand;
            }else{
                item.BackColor=panel.BackColor;
                item.ForeColor=panel.ForeColor;
            }
        }
        panel.Invalidate(true);
    }
    void ShowWidget(string raw){
        if(!widgetOn){if(widget!=null)widget.Hide();return;}
        string[][] rows=json.Deserialize<string[][]>(raw);
        if(widget==null){
            widget=new Form{Text="برنامه‌ریز  ·  امروز",FormBorderStyle=FormBorderStyle.FixedToolWindow,TopMost=true,
                StartPosition=FormStartPosition.Manual,ShowInTaskbar=false,BackColor=Color.FromArgb(32,34,48),
                ForeColor=Color.White,Font=new Font("Segoe UI",10),ClientSize=new Size(316,304)};
#if QA
            widget.Opacity=0;
#endif
            var screen=Screen.FromControl(this).WorkingArea;
            widget.Location=new Point(screen.Right-widget.Width-24,screen.Top+28);
            todayTitle=new Label{Top=10,Left=14,Width=286,Height=30,TextAlign=ContentAlignment.MiddleRight,UseMnemonic=false};
            todayRows=new ListBox{Top=46,Left=12,Width=292,Height=195,RightToLeft=RightToLeft.Yes,BorderStyle=BorderStyle.None,
                BackColor=widget.BackColor,ForeColor=Color.White,DrawMode=DrawMode.OwnerDrawFixed,ItemHeight=32};
            todayRows.DrawItem+=(s,e)=>{
                if(e.Index<0)return;
                e.DrawBackground();
                TextRenderer.DrawText(e.Graphics,todayRows.Items[e.Index].ToString(),todayRows.Font,e.Bounds,(e.State&DrawItemState.Selected)!=0?SystemColors.HighlightText:todayRows.ForeColor,
                    TextFormatFlags.Right|TextFormatFlags.RightToLeft|TextFormatFlags.VerticalCenter|TextFormatFlags.EndEllipsis|TextFormatFlags.NoPrefix);
            };
            todayRows.Click+=(s,e)=>{
                int i=todayRows.SelectedIndex;
                if(i>=0&&i<rowIds.Length){RestoreWindow();Send("action:task:"+rowIds[i]);}
            };
            widget.Controls.Add(todayTitle);widget.Controls.Add(todayRows);
            foreach(string action in new[]{"today","quick"}){
                var button=new Button{Text=action=="today"?"نمای امروز":"کار جدید",Top=251,Left=action=="today"?12:164,Width=140,Height=38,
                    BackColor=Color.FromArgb(76,73,186),FlatStyle=FlatStyle.Flat,ForeColor=Color.White};
                button.FlatAppearance.BorderSize=0;
                string a=action;
                button.Click+=(s,e)=>{RestoreWindow();Send("action:"+a);};
                widget.Controls.Add(button);
            }
            StylePanel(widget);
            widget.FormClosing+=(s,e)=>{
                if(!exiting&&e.CloseReason==CloseReason.UserClosing){
                    e.Cancel=true;widget.Hide();widgetOn=false;
                    try{Persist();Options("");}catch{Options("تنظیمات ذخیره نشد.");}
                }
            };
        }
        todayTitle.Text=rows[0][0];todayTitle.RightToLeft=RightToLeft.Yes;
        rowIds=rows.Skip(1).Select(a=>a[0]).ToArray();
        todayRows.BeginUpdate();todayRows.Items.Clear();
        foreach(var row in rows.Skip(1))todayRows.Items.Add(row[1]);
        todayRows.EndUpdate();
        if(!widget.Visible)widget.Show();
    }
    string candidate,baseline;
    void PreviewCopy(){
        candidate=null;
        using(var picker=new OpenFileDialog{InitialDirectory=Copies,Filter="Planner (*.sqlite3)|*.sqlite3",CheckFileExists=true}){
            if(picker.ShowDialog(this)!=DialogResult.OK)return;
            ReadCopy(picker.FileName);
        }
    }
    void ReadCopy(string filename){
            if(new FileInfo(filename).Length>128*1024*1024)throw new IOException();
            var temp=Directory.CreateDirectory(Path.Combine(folder,"Preview-"+Guid.NewGuid().ToString("N")));
            var file=Path.Combine(temp.FullName,"planner.sqlite3");
            try{
                File.Copy(filename,file);
                File.SetAttributes(file,FileAttributes.Normal);
                using(var copy=new Database(temp.FullName))candidate=copy.Read();
                if(String.IsNullOrEmpty(candidate))throw new IOException();
                baseline=db.Read();
                Send("preview-copy:"+candidate);
            }finally{if(File.Exists(file))File.Delete(file);temp.Delete();}
    }
    void ApplyCopy(){
        if(candidate==null||baseline!=db.Read())throw new IOException();
        db.Backup(Copies,"BeforeRestore-");
        db.Save(candidate);
        Send("restored:"+candidate);
        candidate=baseline=null;
    }
    void DesktopMessage(string m){
        try{
            if(m.StartsWith("theme:")&&m.Length==14){
                night=m[6]=='1';
                accent=ColorTranslator.FromHtml(m.Substring(7));
                StylePanel(widget);StylePanel(mini);
                return;
            }
            if(m=="status"){Options(backupError);return;}
            if(m.StartsWith("rows:")){ShowWidget(m.Substring(5));return;}
            if(m=="restore"){PreviewCopy();return;}
            if(m=="apply"){ApplyCopy();return;}
            if(m=="cancel"){candidate=baseline=null;return;}
            switch(m){
                case "startup": Startup(!AutoStart());break;
                case "hot": HotKey(!hot);break;
                case "widget": widgetOn=!widgetOn;if(!widgetOn&&widget!=null)widget.Hide();break;
                case "0":case "1":case "7":interval=int.Parse(m);nextCheck=DateTime.MinValue;break;
                default:return;
            }
            Persist();Options("");Scheduled();
        }catch{
            if(m=="restore"||m=="apply")Send("restore-error");
            else Options(m=="hot"?"میان‌بر در دسترس نیست.":"تنظیمات دسکتاپ اعمال نشد.");
        }
    }
}
