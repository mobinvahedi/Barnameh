using System;
using System.IO;
using System.Runtime.InteropServices;
using System.Globalization;

sealed class Database : IDisposable {
    const string Lib = "winsqlite3.dll";
    [DllImport(Lib, CallingConvention=CallingConvention.Cdecl, CharSet=CharSet.Unicode, ExactSpelling=true)]
    static extern int sqlite3_open16(string path, out IntPtr db);
    [DllImport(Lib, CallingConvention=CallingConvention.Cdecl, CharSet=CharSet.Unicode, ExactSpelling=true)]
    static extern int sqlite3_prepare16_v2(IntPtr db,string sql,int n,out IntPtr stmt,IntPtr tail);
    [DllImport(Lib, CallingConvention=CallingConvention.Cdecl, CharSet=CharSet.Unicode, ExactSpelling=true)]
    static extern int sqlite3_bind_text16(IntPtr stmt,int index,string value,int n,IntPtr lifetime);
    [DllImport(Lib, CallingConvention=CallingConvention.Cdecl)] static extern IntPtr sqlite3_column_text16(IntPtr stmt,int index);
    [DllImport(Lib, CallingConvention=CallingConvention.Cdecl)] static extern IntPtr sqlite3_errmsg16(IntPtr db);
    [DllImport(Lib, CallingConvention=CallingConvention.Cdecl)] static extern int sqlite3_step(IntPtr stmt);
    [DllImport(Lib, CallingConvention=CallingConvention.Cdecl)] static extern int sqlite3_finalize(IntPtr stmt);
    [DllImport(Lib, CallingConvention=CallingConvention.Cdecl)] static extern int sqlite3_close(IntPtr db);
    IntPtr db;
    readonly string file;
    public Database(string dir) {
        file=Path.Combine(dir,"planner.sqlite3");
        bool existing=File.Exists(file) && new FileInfo(file).Length>0;
        try {
            Check(sqlite3_open16(file,out db));
            Run("PRAGMA busy_timeout=2000");
            if(Run("PRAGMA quick_check")!="ok") throw new IOException("پایگاه داده سالم نیست.");
            string version=Run("PRAGMA user_version");
            if(version=="0" && !existing) {
                Run("BEGIN IMMEDIATE");
                Run("CREATE TABLE snapshots (id INTEGER PRIMARY KEY CHECK(id in (1,2)), body TEXT NOT NULL, updated TEXT DEFAULT CURRENT_TIMESTAMP)");
                Run("PRAGMA user_version=1");
                Run("COMMIT");
            } else if(version!="1") throw new IOException("نسخهٔ پایگاه داده پشتیبانی نمی‌شود.");
            Run("PRAGMA journal_mode=DELETE");
            Run("PRAGMA synchronous=FULL");
        } catch {Dispose();throw;}
    }
    void Check(int rc) {
        if(rc!=0) throw new IOException(db==IntPtr.Zero?"SQLite "+rc:Marshal.PtrToStringUni(sqlite3_errmsg16(db)));
    }
    string Run(string sql,string value=null) {
        IntPtr stmt;
        Check(sqlite3_prepare16_v2(db,sql,-1,out stmt,IntPtr.Zero));
        try {
            if(value!=null) Check(sqlite3_bind_text16(stmt,1,value,-1,new IntPtr(-1)));
            int rc=sqlite3_step(stmt);
            if(rc==100) return Marshal.PtrToStringUni(sqlite3_column_text16(stmt,0));
            if(rc!=101) Check(rc);
            return null;
        } finally {sqlite3_finalize(stmt);}
    }
    public string Read() {return Run("SELECT body FROM snapshots WHERE id=1");}
    public void Save(string body) {
        Run("BEGIN IMMEDIATE");
        try {
            Run("INSERT OR REPLACE INTO snapshots SELECT 2,body,updated FROM snapshots WHERE id=1");
            Run("INSERT OR REPLACE INTO snapshots(id,body) VALUES(1,?)",body);
            Run("COMMIT");
        } catch {Run("ROLLBACK");throw;}
    }
    // Called on the same thread as Save, with a single writer and DELETE journaling.
    public void Backup(string folder,string prefix="Barnameh-") {
        Directory.CreateDirectory(folder);
        string name=DateTime.Now.ToString("yyyyMMdd-HHmmss-fff",CultureInfo.InvariantCulture);
        string path=Path.Combine(folder,prefix+name+".sqlite3");
        File.Copy(file,path,false);
        File.SetLastWriteTimeUtc(path,DateTime.UtcNow);
    }
    public void Dispose(){if(db!=IntPtr.Zero) sqlite3_close(db);db=IntPtr.Zero;}
}
