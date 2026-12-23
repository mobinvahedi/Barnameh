using System;
using System.IO;
using System.Drawing;
using System.Windows.Forms;
using System.Web.Script.Serialization;

partial class Planner {
    Form mini;
    Label miniClock,miniTitle;
    Button miniPause;
    long slept;
    int volume=80,tone;
    void SoundSettings(string raw){
        string[] pair=raw.Split(',');
        int v,t;
        if(pair.Length==2&&int.TryParse(pair[0],out v)&&int.TryParse(pair[1],out t)){
            volume=Math.Max(0,Math.Min(100,v));
            tone=Math.Max(0,Math.Min(2,t));
        }
    }
    void PlayBell(){
        if(volume==0)return;
        using(var src=typeof(Planner).Assembly.GetManifestResourceStream("chime"))
        using(var stream=new MemoryStream()){
            src.CopyTo(stream);
            byte[] wave=stream.ToArray();
            int rate=new int[]{44100,35280,52920}[tone];
            BitConverter.GetBytes(rate).CopyTo(wave,24);
            BitConverter.GetBytes(rate*2).CopyTo(wave,28);
            for(int i=44;i<wave.Length;i+=2){
                int sample=BitConverter.ToInt16(wave,i)*volume/100;
                wave[i]=(byte)sample;wave[i+1]=(byte)(sample>>8);
            }
            bell.Stop();
            var old=bell.Stream;
            bell.Stream=new MemoryStream(wave);
            if(old!=null)old.Dispose();
            bell.Play();
        }
    }
    protected override void WndProc(ref Message m){
        if(m.Msg==0x312&&m.WParam.ToInt32()==Shortcut&&ready&&hot){RestoreWindow();Send("action:quick");return;}
        if(m.Msg==0x218&&ready){
            if(m.WParam.ToInt32()==4){
                slept=DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();
                Send("mini-control:sleep:"+slept);
            }
            if((m.WParam.ToInt32()==18||m.WParam.ToInt32()==7)&&slept>0){
                Send("mini-control:sleep:"+slept);
                slept=0;
            }
        }
        base.WndProc(ref m);
    }
    Button MiniButton(string text,int x,Action action){
        var b=new Button{Text=text,Left=x,Top=74,Width=124,Height=35,FlatStyle=FlatStyle.Flat,
            BackColor=Color.FromArgb(72,70,178),ForeColor=Color.White,Cursor=Cursors.Hand};
        b.FlatAppearance.BorderSize=0;
        b.Click+=(s,e)=>action();
        mini.Controls.Add(b);
        return b;
    }
    void Mini(string payload){
        if(payload.Length==0){if(mini!=null)mini.Hide();return;}
        string[] args=new JavaScriptSerializer().Deserialize<string[]>(payload);
        if(args.Length!=3)return;
        if(mini==null){
            mini=new Form{Text="برنامه‌ریز  ·  تمرکز",TopMost=true,ShowInTaskbar=false,FormBorderStyle=FormBorderStyle.FixedToolWindow,
              StartPosition=FormStartPosition.Manual,BackColor=Color.FromArgb(31,32,44),ForeColor=Color.White,
              Font=new Font("Segoe UI",10),ClientSize=new Size(284,122)};
            #if QA
            mini.Opacity=0;
            #endif
            var area=Screen.FromControl(this).WorkingArea;
            mini.Location=new Point(area.Right-mini.Width-24,area.Bottom-mini.Height-24);
            miniTitle=new Label{Left=12,Top=5,Width=260,Height=24,AutoEllipsis=true,TextAlign=ContentAlignment.MiddleCenter,
                UseMnemonic=false,RightToLeft=RightToLeft.Yes};
            miniClock=new Label{Left=6,Top=27,Width=272,Height=44,TextAlign=ContentAlignment.MiddleCenter,
                Font=new Font("Segoe UI",21,FontStyle.Bold)};
            mini.Controls.Add(miniTitle);mini.Controls.Add(miniClock);
            MiniButton("نمای کامل",12,()=>{RestoreWindow();Send("mini-control:open");});
            miniPause=MiniButton("مکث",148,()=>Send("mini-control:pause"));
            StylePanel(mini);
            mini.FormClosing+=(s,e)=>{
                if(!exiting&&e.CloseReason==CloseReason.UserClosing){e.Cancel=true;mini.Hide();Send("mini-control:close");}
            };
        }
        miniClock.Text=args[0];
        miniTitle.Text=args[1];
        miniPause.Enabled=args[2]!="done";
        miniPause.Text=args[2]=="run"?"مکث":args[2]=="pause"?"ادامه":"پایان دوره";
        if(!mini.Visible)mini.Show();
    }
}
