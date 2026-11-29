// Morse — Trình diễn các vai trò (công cụ cho người thuyết trình)
// - Kịch bản theo CẢNH: mỗi cảnh tự xếp vai trò, tự mở đúng trang trong từng cửa sổ, tự đặt cỡ chữ; Ctrl+Alt+→ sang cảnh tiếp.
// - Dùng được bút trình chiếu (PageDown/PageUp), bảng ghi chú người trình bày (màn hình laptop), tên cảnh cho khán giả,
//   màn hình đen tạm dừng, chọn màn hình chiếu.
// - Mỗi vai trò một hồ sơ Chrome riêng (đăng nhập 1 lần là nhớ), cửa sổ dạng ứng dụng, nhãn vai trò bám trên cửa sổ.
// Biên dịch: build.cmd (trình biên dịch C# có sẵn trong Windows, không cần cài gì).
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Text;
using System.IO;
using System.Management;
using System.Net;
using System.Net.WebSockets;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Timer = System.Windows.Forms.Timer;

namespace MorseTrinhDien
{
    static class Native
    {
        [DllImport("user32.dll")] public static extern bool RegisterHotKey(IntPtr hWnd, int id, uint mod, uint vk);
        [DllImport("user32.dll")] public static extern bool UnregisterHotKey(IntPtr hWnd, int id);
        [DllImport("user32.dll")] public static extern bool IsWindow(IntPtr h);
        [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
        [DllImport("user32.dll")] public static extern bool IsZoomed(IntPtr h);
        [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr h);
        [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int cmd);
        [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
        [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
        [DllImport("user32.dll")] public static extern bool BringWindowToTop(IntPtr h);
        [DllImport("user32.dll")] public static extern bool MoveWindow(IntPtr h, int x, int y, int w, int hh, bool repaint);
        [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
        [DllImport("user32.dll")] public static extern bool PostMessage(IntPtr h, uint msg, IntPtr w, IntPtr l);
        [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
        [DllImport("user32.dll")] public static extern bool AttachThreadInput(uint a, uint b, bool attach);
        [DllImport("kernel32.dll")] public static extern uint GetCurrentThreadId();
        [DllImport("user32.dll")] public static extern short GetAsyncKeyState(int vk);
        [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetClassName(IntPtr h, StringBuilder s, int n);
        [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetWindowTextLength(IntPtr h);
        public delegate bool EnumProc(IntPtr h, IntPtr l);
        [DllImport("user32.dll")] public static extern bool EnumWindows(EnumProc f, IntPtr l);
        [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
        [DllImport("user32.dll")] public static extern bool ReleaseCapture();
        [DllImport("user32.dll")] public static extern IntPtr SendMessage(IntPtr h, int msg, int w, int l);
        [DllImport("dwmapi.dll")] public static extern int DwmGetWindowAttribute(IntPtr h, int attr, out RECT r, int size);
        [DllImport("user32.dll", EntryPoint = "SetWindowLongPtrW")] static extern IntPtr SetWindowLongPtr64(IntPtr h, int i, IntPtr v);
        [DllImport("user32.dll", EntryPoint = "SetWindowLongW")] static extern int SetWindowLong32(IntPtr h, int i, int v);
        public static void SetOwner(IntPtr child, IntPtr owner) { if (IntPtr.Size == 8) SetWindowLongPtr64(child, -8, owner); else SetWindowLong32(child, -8, owner.ToInt32()); }
        [StructLayout(LayoutKind.Sequential)] public struct RECT { public int Left, Top, Right, Bottom; }
        public const int SW_MAXIMIZE = 3, SW_MINIMIZE = 6, SW_RESTORE = 9;
        public const uint WM_CLOSE = 0x10, MOD_ALT = 1, MOD_CONTROL = 2, MOD_NOREPEAT = 0x4000;

        public static Rectangle Frame(IntPtr h)
        {
            RECT r;
            if (DwmGetWindowAttribute(h, 9, out r, Marshal.SizeOf(typeof(RECT))) != 0) GetWindowRect(h, out r);
            return Rectangle.FromLTRB(r.Left, r.Top, r.Right, r.Bottom);
        }
        public static void Activate(IntPtr h)
        {
            if (IsIconic(h)) ShowWindow(h, SW_RESTORE);
            uint pid, fg = GetWindowThreadProcessId(GetForegroundWindow(), out pid), me = GetCurrentThreadId();
            if (fg != me) AttachThreadInput(me, fg, true);
            BringWindowToTop(h); SetForegroundWindow(h);
            if (fg != me) AttachThreadInput(me, fg, false);
        }
        /// Kéo form không viền bằng chuột
        public static void DragMove(Form f) { ReleaseCapture(); SendMessage(f.Handle, 0xA1, 2, 0); }
    }

    // ---------------- Điều khiển trang trong cửa sổ Chrome (cổng gỡ lỗi nội bộ 127.0.0.1) ----------------
    static class Cdp
    {
        static string Get(string url, int timeout)
        {
            var rq = (HttpWebRequest)WebRequest.Create(url); rq.Timeout = timeout; rq.ReadWriteTimeout = timeout; rq.Proxy = null;
            using (var rs = rq.GetResponse()) using (var sr = new StreamReader(rs.GetResponseStream(), Encoding.UTF8)) return sr.ReadToEnd();
        }
        public static bool Ready(int port) { try { Get("http://127.0.0.1:" + port + "/json/version", 600); return true; } catch { return false; } }
        /// Chạy một đoạn JavaScript trong trang chính của cửa sổ
        public static bool Eval(int port, string expr)
        {
            try
            {
                var js = new JavaScriptSerializer();
                var list = js.Deserialize<List<Dictionary<string, object>>>(Get("http://127.0.0.1:" + port + "/json", 1000));
                string ws = null;
                foreach (var t in list) { object ty, w; if (t.TryGetValue("type", out ty) && (ty as string) == "page" && t.TryGetValue("webSocketDebuggerUrl", out w)) { ws = w as string; break; } }
                if (ws == null) return false;
                using (var c = new ClientWebSocket())
                {
                    if (!c.ConnectAsync(new Uri(ws), CancellationToken.None).Wait(2000)) return false;
                    var msg = js.Serialize(new Dictionary<string, object> { { "id", 1 }, { "method", "Runtime.evaluate" }, { "params", new Dictionary<string, object> { { "expression", expr } } } });
                    var bytes = Encoding.UTF8.GetBytes(msg);
                    c.SendAsync(new ArraySegment<byte>(bytes), WebSocketMessageType.Text, true, CancellationToken.None).Wait(2000);
                    var buf = new byte[4096];
                    c.ReceiveAsync(new ArraySegment<byte>(buf), CancellationToken.None).Wait(2000);
                    return true;
                }
            }
            catch { return false; }
        }
        /// Chuyển trang trong ứng dụng (dùng bộ định tuyến của Nuxt — không tải lại trang); không được thì tải trang mới
        public static bool Navigate(int port, string path)
        {
            var p = new JavaScriptSerializer().Serialize(path);
            return Eval(port, "(function(p){try{var a=document.querySelector('#__nuxt');var r=a&&a.__vue_app__&&a.__vue_app__.config.globalProperties.$router;" +
                "if(r){if(r.currentRoute.value.fullPath!==p)r.push(p);return 'spa'}}catch(e){}if(location.pathname+location.search!==p)location.assign(p);return 'load'})(" + p + ")");
        }
        public static bool Reload(int port) { return Eval(port, "location.reload()"); }
    }

    class Role
    {
        public string Name, Key, Path;
        public int Port;
        public Color Tone;
        public IntPtr Hwnd = IntPtr.Zero;
        public int Zoom = 0;
        public RoleBadge Badge;
        public CheckBox Show;
        public Role(string name, string key, string path, int port, Color tone) { Name = name; Key = key; Path = path; Port = port; Tone = tone; }
    }

    class Scene
    {
        public string Name = "", Note = "";
        public List<int> Roles = new List<int>();
        public Dictionary<int, string> Pages = new Dictionary<int, string>();
    }

    static class UI
    {
        public static readonly Color Cream = Color.FromArgb(255, 251, 240), Ink = Color.FromArgb(30, 27, 24), Muted = Color.FromArgb(120, 110, 98),
            Brand = Color.FromArgb(177, 24, 45), Line = Color.FromArgb(223, 209, 184), Night = Color.FromArgb(24, 22, 20);
        public static GraphicsPath Round(Rectangle r, int rad)
        {
            var p = new GraphicsPath(); int d = rad * 2;
            p.AddArc(r.X, r.Y, d, d, 180, 90); p.AddArc(r.Right - d, r.Y, d, d, 270, 90);
            p.AddArc(r.Right - d, r.Bottom - d, d, d, 0, 90); p.AddArc(r.X, r.Bottom - d, d, d, 90, 90);
            p.CloseFigure(); return p;
        }
        public static Color Mix(Color a, Color b, double t) { return Color.FromArgb((int)(a.R + (b.R - a.R) * t), (int)(a.G + (b.G - a.G) * t), (int)(a.B + (b.B - a.B) * t)); }
        public static Label Section(string t, int x, int y) { return new Label { Text = t.ToUpperInvariant(), Location = new Point(x, y), AutoSize = true, Font = new Font("Segoe UI Semibold", 8f), ForeColor = Muted }; }
    }

    class RButton : Button
    {
        public Color Fill = Color.White, Ink = UI.Ink, Line = UI.Line;
        public string Hint = "";
        bool hover;
        public RButton() { FlatStyle = FlatStyle.Flat; FlatAppearance.BorderSize = 0; Cursor = Cursors.Hand; SetStyle(ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer | ControlStyles.UserPaint, true); }
        protected override void OnMouseEnter(EventArgs e) { hover = true; Invalidate(); base.OnMouseEnter(e); }
        protected override void OnMouseLeave(EventArgs e) { hover = false; Invalidate(); base.OnMouseLeave(e); }
        protected override void OnPaint(PaintEventArgs e)
        {
            var g = e.Graphics; g.SmoothingMode = SmoothingMode.AntiAlias; g.TextRenderingHint = TextRenderingHint.ClearTypeGridFit;
            g.Clear(Parent == null ? Color.White : Parent.BackColor);
            var r = new Rectangle(0, 0, Width - 1, Height - 1);
            using (var p = UI.Round(r, 10))
            {
                var fill = hover ? UI.Mix(Fill, Fill.GetBrightness() > 0.8 ? Color.FromArgb(240, 232, 214) : Color.Black, 0.14) : Fill;
                using (var b = new SolidBrush(fill)) g.FillPath(b, p);
                if (Line != Color.Empty) using (var pen = new Pen(Line)) g.DrawPath(pen, p);
            }
            using (var main = new Font("Segoe UI Semibold", 9.5f)) using (var small = new Font("Segoe UI", 8f))
            {
                if (Hint == "") TextRenderer.DrawText(g, Text, main, r, Ink, TextFormatFlags.HorizontalCenter | TextFormatFlags.VerticalCenter);
                else
                {
                    TextRenderer.DrawText(g, Text, main, new Rectangle(0, 3, Width, Height / 2), Ink, TextFormatFlags.HorizontalCenter | TextFormatFlags.Bottom);
                    TextRenderer.DrawText(g, Hint, small, new Rectangle(0, Height / 2 + 1, Width, Height / 2 - 3), UI.Mix(Ink, Fill, 0.38), TextFormatFlags.HorizontalCenter | TextFormatFlags.Top);
                }
            }
        }
    }

    class RoleCard : Panel
    {
        readonly Role role; readonly int index; bool hover;
        public event EventHandler Pick;
        public RoleCard(Role r, int i)
        {
            role = r; index = i; Cursor = Cursors.Hand; DoubleBuffered = true; Size = new Size(200, 70); BackColor = UI.Cream;
            r.Show = new CheckBox { Text = "Trong bố cục", Checked = true, AutoSize = true, Location = new Point(14, 44), Font = new Font("Segoe UI", 8f), ForeColor = UI.Muted, BackColor = Color.White, Cursor = Cursors.Hand };
            Controls.Add(r.Show);
            Click += delegate { if (Pick != null) Pick(this, EventArgs.Empty); };
            MouseEnter += delegate { hover = true; Invalidate(); };
            MouseLeave += delegate { hover = false; Invalidate(); };
        }
        protected override void OnPaint(PaintEventArgs e)
        {
            var g = e.Graphics; g.SmoothingMode = SmoothingMode.AntiAlias; g.TextRenderingHint = TextRenderingHint.ClearTypeGridFit;
            g.Clear(UI.Cream);
            var r = new Rectangle(0, 0, Width - 1, Height - 1);
            using (var p = UI.Round(r, 12))
            {
                using (var b = new SolidBrush(Color.White)) g.FillPath(b, p);
                g.SetClip(p); using (var b = new SolidBrush(role.Tone)) g.FillRectangle(b, 0, 0, 6, Height); g.ResetClip();
                using (var pen = new Pen(hover ? role.Tone : UI.Line, hover ? 1.6f : 1f)) g.DrawPath(pen, p);
            }
            var alive = role.Hwnd != IntPtr.Zero && Native.IsWindow(role.Hwnd);
            using (var b = new SolidBrush(alive ? Color.FromArgb(22, 163, 74) : Color.FromArgb(200, 190, 175))) g.FillEllipse(b, 16, 18, 8, 8);
            using (var f = new Font("Segoe UI Semibold", 11f)) TextRenderer.DrawText(g, role.Name, f, new Point(28, 10), UI.Ink);
            var chip = "Ctrl+Alt+" + (index + 1);
            using (var cf = new Font("Consolas", 8f))
            {
                var sz = TextRenderer.MeasureText(chip, cf);
                var cr = new Rectangle(Width - sz.Width - 20, 12, sz.Width + 8, 20);
                using (var p = UI.Round(cr, 5)) using (var b = new SolidBrush(UI.Mix(role.Tone, Color.White, 0.86))) g.FillPath(b, p);
                TextRenderer.DrawText(g, chip, cf, cr, UI.Mix(role.Tone, Color.Black, 0.25), TextFormatFlags.HorizontalCenter | TextFormatFlags.VerticalCenter);
            }
        }
    }

    /// Nhãn vai trò bám trên thanh tiêu đề cửa sổ Chrome
    class RoleBadge : Form
    {
        string text = "";
        public RoleBadge(Role r) { FormBorderStyle = FormBorderStyle.None; ShowInTaskbar = false; StartPosition = FormStartPosition.Manual; BackColor = r.Tone; Opacity = 0.95; Size = new Size(10, 10); }
        protected override bool ShowWithoutActivation { get { return true; } }
        protected override CreateParams CreateParams { get { var cp = base.CreateParams; cp.ExStyle |= 0x80 | 0x08000000 | 0x20 | 0x80000; return cp; } }
        public void SetText(string t)
        {
            if (t == text) return;
            text = t;
            using (var f = new Font("Segoe UI Semibold", 9.5f)) { var s = TextRenderer.MeasureText(t, f); Size = new Size(s.Width + 22, 24); }
            using (var p = UI.Round(new Rectangle(0, 0, Width, Height), 8)) Region = new Region(p);
            Invalidate();
        }
        protected override void OnPaint(PaintEventArgs e)
        {
            using (var f = new Font("Segoe UI Semibold", 9.5f)) TextRenderer.DrawText(e.Graphics, text, f, ClientRectangle, Color.White, TextFormatFlags.HorizontalCenter | TextFormatFlags.VerticalCenter);
        }
    }

    /// Tên cảnh hiện to giữa màn hình chiếu vài giây (cho khán giả biết đang ở phần nào)
    class SceneToast : Form
    {
        string title = "", sub = "";
        readonly Timer fade = new Timer { Interval = 30 };
        int life;
        public SceneToast()
        {
            FormBorderStyle = FormBorderStyle.None; ShowInTaskbar = false; StartPosition = FormStartPosition.Manual; BackColor = UI.Night; TopMost = true;
            fade.Tick += delegate { life -= 30; if (life < 400) Opacity = Math.Max(0, life / 400.0 * 0.94); if (life <= 0) { fade.Stop(); Hide(); } };
        }
        protected override bool ShowWithoutActivation { get { return true; } }
        protected override CreateParams CreateParams { get { var cp = base.CreateParams; cp.ExStyle |= 0x80 | 0x08000000 | 0x20 | 0x80000; return cp; } }
        public void Flash(Rectangle screen, string t, string s)
        {
            title = t; sub = s;
            int w = 0;
            using (var f = new Font("Segoe UI Semibold", 24f)) w = Math.Max(w, TextRenderer.MeasureText(t, f).Width);
            using (var f = new Font("Segoe UI", 12f)) w = Math.Max(w, TextRenderer.MeasureText(s, f).Width);
            Size = new Size(w + 80, 112);
            Location = new Point(screen.X + (screen.Width - Width) / 2, screen.Y + (screen.Height - Height) / 2);
            using (var p = UI.Round(new Rectangle(0, 0, Width, Height), 18)) Region = new Region(p);
            Opacity = 0.94; life = 1900; Show(); Invalidate(); fade.Start();
        }
        protected override void OnPaint(PaintEventArgs e)
        {
            var g = e.Graphics; g.TextRenderingHint = TextRenderingHint.ClearTypeGridFit;
            using (var f = new Font("Segoe UI", 12f)) TextRenderer.DrawText(g, sub, f, new Rectangle(0, 16, Width, 26), Color.FromArgb(255, 210, 120), TextFormatFlags.HorizontalCenter);
            using (var f = new Font("Segoe UI Semibold", 24f)) TextRenderer.DrawText(g, title, f, new Rectangle(0, 44, Width, 50), Color.White, TextFormatFlags.HorizontalCenter);
        }
    }

    /// Màn hình đen tạm dừng (như phím B trong PowerPoint)
    class Blackout : Form
    {
        public Blackout() { FormBorderStyle = FormBorderStyle.None; ShowInTaskbar = false; StartPosition = FormStartPosition.Manual; BackColor = Color.Black; TopMost = true; }
        protected override bool ShowWithoutActivation { get { return true; } }
        protected override CreateParams CreateParams { get { var cp = base.CreateParams; cp.ExStyle |= 0x80 | 0x08000000; return cp; } }
    }

    /// Bảng ghi chú người trình bày: cảnh hiện tại, lời nên nói, cảnh kế tiếp, đồng hồ
    class NotesForm : Form
    {
        public string Head = "", Title = "", Note = "", Next = "";
        public DateTime Started = DateTime.MinValue;
        readonly Timer clock = new Timer { Interval = 1000 };
        public NotesForm()
        {
            FormBorderStyle = FormBorderStyle.None; ShowInTaskbar = false; StartPosition = FormStartPosition.Manual; BackColor = UI.Night; TopMost = true;
            Size = new Size(470, 250); DoubleBuffered = true; Opacity = 0.96;
            MouseDown += delegate (object s, MouseEventArgs e) { if (e.Button == MouseButtons.Left) Native.DragMove(this); };
            clock.Tick += delegate { Invalidate(); }; clock.Start();
            Shown += delegate { using (var p = UI.Round(new Rectangle(0, 0, Width, Height), 14)) Region = new Region(p); };
        }
        protected override bool ShowWithoutActivation { get { return true; } }
        protected override CreateParams CreateParams { get { var cp = base.CreateParams; cp.ExStyle |= 0x80 | 0x08000000; return cp; } }
        protected override void OnPaint(PaintEventArgs e)
        {
            var g = e.Graphics; g.TextRenderingHint = TextRenderingHint.ClearTypeGridFit;
            var amber = Color.FromArgb(255, 200, 100); var soft = Color.FromArgb(170, 165, 158);
            using (var f = new Font("Segoe UI Semibold", 9f)) TextRenderer.DrawText(g, Head, f, new Point(18, 14), amber);
            var el = Started == DateTime.MinValue ? "00:00" : (DateTime.Now - Started).ToString(@"mm\:ss");
            using (var f = new Font("Consolas", 14f, FontStyle.Bold)) TextRenderer.DrawText(g, "⏱ " + el, f, new Rectangle(0, 8, Width - 18, 30), Color.White, TextFormatFlags.Right);
            using (var f = new Font("Segoe UI Semibold", 15f)) TextRenderer.DrawText(g, Title, f, new Rectangle(18, 38, Width - 36, 34), Color.White, TextFormatFlags.EndEllipsis);
            using (var f = new Font("Segoe UI", 10.5f)) TextRenderer.DrawText(g, Note, f, new Rectangle(18, 76, Width - 36, 112), Color.FromArgb(235, 232, 226), TextFormatFlags.WordBreak | TextFormatFlags.EndEllipsis);
            using (var pen = new Pen(Color.FromArgb(60, 56, 52))) g.DrawLine(pen, 18, 194, Width - 18, 194);
            using (var f = new Font("Segoe UI", 9f)) TextRenderer.DrawText(g, "Tiếp theo: " + Next, f, new Rectangle(18, 200, Width - 36, 20), soft, TextFormatFlags.EndEllipsis);
            using (var f = new Font("Segoe UI", 8f)) TextRenderer.DrawText(g, "Ctrl+Alt+→ tiếp · ← trước · N ẩn ghi chú · B màn đen · kéo để dời", f, new Point(18, 224), Color.FromArgb(120, 116, 110));
        }
    }

    class MainForm : Form
    {
        static readonly string DataDir = System.IO.Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "MorseTrinhDien");
        static readonly string ConfigFile = System.IO.Path.Combine(DataDir, "cau-hinh.ini");
        static readonly string ScriptFile = System.IO.Path.Combine(DataDir, "kich-ban.txt");
        static readonly int[] ZoomLevels = { 33, 50, 67, 75, 80, 90, 100, 110, 125, 150 };
        readonly List<Role> roles = new List<Role> {
            new Role("Tiểu đoàn", "TieuDoan", "/manage/overview", 9411, Color.FromArgb(197, 31, 50)),
            new Role("Đại đội",   "DaiDoi",   "/manage/overview", 9412, Color.FromArgb(217, 119, 6)),
            new Role("Trung đội", "TrungDoi", "/manage",          9413, Color.FromArgb(22, 128, 61)),
            new Role("Học viên",  "HocVien",  "/account",         9414, Color.FromArgb(37, 99, 235)),
        };
        static readonly int[][] Presets = { new[] { 0, 1, 2, 3 }, new[] { 0, 1, 2 }, new[] { 1, 2, 3 }, new[] { 0, 1 }, new[] { 1, 2 } };
        static readonly string[] PresetNames = { "4 vai trò", "3 cấp cán bộ", "Đại đội + Trung đội + Học viên", "Tiểu đoàn + Đại đội", "Đại đội + Trung đội" };

        readonly Dictionary<string, string> cfg = new Dictionary<string, string>();
        readonly TextBox urlBox = new TextBox();
        readonly Label status = new Label();
        readonly NotifyIcon tray = new NotifyIcon();
        readonly ComboBox pairA = new ComboBox(), pairB = new ComboBox(), screenBox = new ComboBox();
        readonly ComboBox[] zoomBoxes = new ComboBox[4];
        readonly CheckBox clickerBox = new CheckBox(), toastBox = new CheckBox(), notesBox = new CheckBox();
        readonly ListBox sceneList = new ListBox();
        readonly Label sceneHead = new Label(), sceneTitle = new Label(), sceneNote = new Label();
        readonly List<RoleCard> cards = new List<RoleCard>();
        readonly Timer badgeTimer = new Timer { Interval = 120 };
        readonly SceneToast toast = new SceneToast();
        readonly Blackout black = new Blackout();
        readonly NotesForm notes = new NotesForm();
        List<Scene> scenes = new List<Scene>();
        int sceneIdx = -1;
        List<int> current = new List<int>();
        int maximized = -1;
        bool clickerOn;
        readonly string chrome;

        public MainForm()
        {
            chrome = FindChrome();
            LoadConfig();
            LoadScript();
            Text = "Morse — Trình diễn";
            Font = new Font("Segoe UI", 9f);
            FormBorderStyle = FormBorderStyle.FixedSingle; MaximizeBox = false;
            StartPosition = FormStartPosition.CenterScreen;
            ClientSize = new Size(920, 660);
            BackColor = UI.Cream; DoubleBuffered = true;
            try { Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath); } catch { }

            // ---- Đầu trang
            Controls.Add(new PictureBox { Image = Icon != null ? Icon.ToBitmap() : null, SizeMode = PictureBoxSizeMode.Zoom, Size = new Size(40, 40), Location = new Point(20, 16) });
            Controls.Add(new Label { Text = "Trình diễn Morse", Font = new Font("Segoe UI Semibold", 15f), ForeColor = UI.Ink, Location = new Point(68, 12), AutoSize = true });
            Controls.Add(new Label { Text = "Bấm Ctrl+Alt+→ (hoặc nút Next trên bút trình chiếu) để sang cảnh tiếp — mọi thứ tự xếp, tự mở trang.", ForeColor = UI.Muted, Location = new Point(70, 42), AutoSize = true });
            AddBtn("Phím tắt", "Ctrl+Alt+H", 800, 16, 100, delegate { ShowHelp(); }, 44);

            // ================= CỘT TRÁI: KỊCH BẢN =================
            Controls.Add(UI.Section("Kịch bản trình diễn", 20, 82));
            var sceneCard = new Panel { Location = new Point(20, 102), Size = new Size(430, 112), BackColor = Color.White };
            sceneCard.Paint += delegate (object s, PaintEventArgs e)
            {
                e.Graphics.SmoothingMode = SmoothingMode.AntiAlias;
                using (var pen = new Pen(UI.Line)) using (var p = UI.Round(new Rectangle(0, 0, sceneCard.Width - 1, sceneCard.Height - 1), 12)) e.Graphics.DrawPath(pen, p);
            };
            sceneHead.SetBounds(16, 12, 400, 18); sceneHead.Font = new Font("Segoe UI Semibold", 8.5f); sceneHead.ForeColor = UI.Brand; sceneHead.BackColor = Color.White;
            sceneTitle.SetBounds(16, 30, 400, 28); sceneTitle.Font = new Font("Segoe UI Semibold", 13f); sceneTitle.ForeColor = UI.Ink; sceneTitle.BackColor = Color.White; sceneTitle.AutoEllipsis = true;
            sceneNote.SetBounds(16, 60, 400, 46); sceneNote.ForeColor = UI.Muted; sceneNote.BackColor = Color.White; sceneNote.AutoEllipsis = true;
            sceneCard.Controls.Add(sceneHead); sceneCard.Controls.Add(sceneTitle); sceneCard.Controls.Add(sceneNote);
            Controls.Add(sceneCard);

            AddBtn("◀  Trước", "Ctrl+Alt+←", 20, 224, 120, delegate { GoScene(sceneIdx - 1); });
            var next = AddBtn("Cảnh tiếp  ▶", "Ctrl+Alt+→ · bút: Next", 148, 224, 182, delegate { GoScene(sceneIdx + 1); });
            next.Fill = UI.Brand; next.Ink = Color.White; next.Line = Color.Empty;
            AddBtn("Về cảnh 1", "Ctrl+Alt+Home", 338, 224, 112, delegate { GoScene(0, true); });

            sceneList.SetBounds(20, 284, 430, 268);
            sceneList.BorderStyle = BorderStyle.FixedSingle; sceneList.DrawMode = DrawMode.OwnerDrawFixed; sceneList.ItemHeight = 26; sceneList.Font = new Font("Segoe UI", 9.5f);
            sceneList.DrawItem += DrawSceneItem;
            sceneList.Click += delegate { if (sceneList.SelectedIndex >= 0 && sceneList.SelectedIndex != sceneIdx) GoScene(sceneList.SelectedIndex); };
            Controls.Add(sceneList);
            AddBtn("Sửa kịch bản", "mở bằng Notepad", 20, 560, 140, delegate { EditScript(); }, 44);
            AddBtn("Tải lại kịch bản", "sau khi sửa", 168, 560, 140, delegate { LoadScript(); FillScenes(); Say("Đã tải lại kịch bản: " + scenes.Count + " cảnh."); }, 44);
            AddBtn("Tải lại trang", "Ctrl+Alt+R", 316, 560, 134, delegate { ReloadPages(); }, 44);

            // ================= CỘT PHẢI =================
            int X = 480;
            Controls.Add(UI.Section("Vai trò · bấm thẻ để phóng to / thu về", X, 82));
            for (int i = 0; i < roles.Count; i++)
            {
                int idx = i;
                var c = new RoleCard(roles[i], i) { Location = new Point(X + (i % 2) * 212, 102 + (i / 2) * 78) };
                c.Pick += delegate { Focus(idx); };
                roles[i].Show.Checked = Get("show." + roles[i].Key, "1") == "1";
                roles[i].Show.CheckedChanged += delegate { cfg["show." + roles[idx].Key] = roles[idx].Show.Checked ? "1" : "0"; SaveConfig(); };
                cards.Add(c); Controls.Add(c);
            }

            Controls.Add(UI.Section("Bố cục nhanh", X, 264));
            string[] hint = { "Ctrl+Alt+5", "Ctrl+Alt+6", "Ctrl+Alt+7", "Ctrl+Alt+8", "" };
            string[] lab = { "4 vai trò", "3 cấp cán bộ", "ĐĐ + TrĐ + HV", "TĐ + ĐĐ", "ĐĐ + TrĐ" };
            for (int p = 0; p < 5; p++) { int pi = p; AddBtn(lab[p], hint[p], X + p * 85, 284, 79, delegate { ArrangePreset(pi); }, 44); }
            AddBtn("Theo dấu tích", "Ctrl+Alt+0", X, 334, 104, delegate { ArrangeSelected(); }, 44);
            AddBtn("Cặp", "Ctrl+Alt+9", X + 110, 334, 58, delegate { ArrangePair(); }, 44);
            foreach (var cb in new[] { pairA, pairB }) { cb.DropDownStyle = ComboBoxStyle.DropDownList; cb.Width = 94; cb.FlatStyle = FlatStyle.Flat; foreach (var r in roles) cb.Items.Add(r.Name); }
            pairA.Location = new Point(X + 174, 345); pairB.Location = new Point(X + 274, 345);
            pairA.SelectedIndex = Clamp(ParseInt(Get("pairA", "2")), 0, 3); pairB.SelectedIndex = Clamp(ParseInt(Get("pairB", "3")), 0, 3);
            pairA.SelectedIndexChanged += delegate { cfg["pairA"] = pairA.SelectedIndex.ToString(); SaveConfig(); };
            pairB.SelectedIndexChanged += delegate { cfg["pairB"] = pairB.SelectedIndex.ToString(); SaveConfig(); };
            Controls.Add(pairA); Controls.Add(pairB);
            AddBtn("Lưu", "Ctrl+Alt+S", X + 374, 334, 46, delegate { SaveLayout(); }, 44);

            Controls.Add(UI.Section("Trình chiếu", X, 390));
            Controls.Add(new Label { Text = "Chiếu các cửa sổ lên:", Location = new Point(X, 413), AutoSize = true, ForeColor = UI.Muted });
            screenBox.DropDownStyle = ComboBoxStyle.DropDownList; screenBox.SetBounds(X + 130, 409, 290, 24); screenBox.FlatStyle = FlatStyle.Flat;
            var screens = Screen.AllScreens;
            for (int i = 0; i < screens.Length; i++) screenBox.Items.Add("Màn hình " + (i + 1) + " — " + screens[i].Bounds.Width + "×" + screens[i].Bounds.Height + (screens[i].Primary ? " (chính)" : " (máy chiếu?)"));
            int defScreen = screens.Length > 1 ? Array.FindIndex(screens, s => !s.Primary) : 0;
            screenBox.SelectedIndex = Clamp(ParseInt(Get("screen", defScreen.ToString())), 0, screens.Length - 1);
            screenBox.SelectedIndexChanged += delegate { cfg["screen"] = screenBox.SelectedIndex.ToString(); SaveConfig(); PlaceNotes(); if (current.Count > 0) Arrange(current, "Đổi màn hình"); };
            Controls.Add(screenBox);
            Check(clickerBox, "Dùng bút trình chiếu (Next/Back = PageDown/PageUp)  ·  Ctrl+Alt+P", X, 440, "clicker", "0", delegate { SetClicker(clickerBox.Checked); });
            Check(toastBox, "Hiện tên cảnh giữa màn hình cho khán giả", X, 462, "toast", "1", null);
            Check(notesBox, "Bảng ghi chú người trình bày  ·  Ctrl+Alt+N", X, 484, "notes", screens.Length > 1 ? "1" : "0", delegate { ShowNotes(notesBox.Checked); });

            Controls.Add(UI.Section("Cỡ chữ trang theo bố cục", X, 512));
            string[] zl = { "Phóng to 1", "2 cửa sổ", "3 cửa sổ", "4 cửa sổ" };
            string[] zd = { "100", "80", "75", "67" };
            for (int i = 0; i < 4; i++)
            {
                int zi = i;
                Controls.Add(new Label { Text = zl[i], Location = new Point(X + i * 106, 532), AutoSize = true, ForeColor = UI.Muted });
                var cb = new ComboBox { DropDownStyle = ComboBoxStyle.DropDownList, Width = 96, Location = new Point(X + i * 106, 550), FlatStyle = FlatStyle.Flat };
                foreach (var z in ZoomLevels) cb.Items.Add(z + "%");
                cb.SelectedItem = Get("zoom" + (i + 1), zd[i]) + "%"; if (cb.SelectedIndex < 0) cb.SelectedItem = zd[i] + "%";
                cb.SelectedIndexChanged += delegate { cfg["zoom" + (zi + 1)] = ZoomLevels[zoomBoxes[zi].SelectedIndex].ToString(); SaveConfig(); ReapplyZoom(); };
                zoomBoxes[i] = cb; Controls.Add(cb);
            }

            urlBox.SetBounds(X, 588, 210, 26); urlBox.BorderStyle = BorderStyle.FixedSingle; urlBox.Text = Get("url", "https://morse.buituantu.com");
            urlBox.Leave += delegate { cfg["url"] = urlBox.Text.Trim().TrimEnd('/'); SaveConfig(); };
            Controls.Add(urlBox);
            AddBtn("Mở lại cửa sổ", "", X + 218, 584, 98, delegate { LaunchAll(); }, 32);
            var close = AddBtn("Đóng tất cả", "", X + 322, 584, 98, delegate { CloseAll(); }, 32);
            close.Fill = Color.FromArgb(253, 236, 236); close.Ink = UI.Brand; close.Line = Color.FromArgb(240, 200, 200);

            status.SetBounds(20, 626, 880, 22); status.ForeColor = UI.Ink;
            Controls.Add(status);

            // ---- Khay hệ thống
            tray.Icon = Icon ?? SystemIcons.Application; tray.Text = "Morse — Trình diễn"; tray.Visible = true;
            var menu = new ContextMenuStrip();
            menu.Items.Add("Bảng điều khiển (Ctrl+Alt+M)", null, delegate { TogglePanel(true); });
            menu.Items.Add("Cảnh tiếp (Ctrl+Alt+→)", null, delegate { GoScene(sceneIdx + 1); });
            menu.Items.Add("Cảnh trước (Ctrl+Alt+←)", null, delegate { GoScene(sceneIdx - 1); });
            menu.Items.Add("-");
            for (int i = 0; i < roles.Count; i++) { int idx = i; menu.Items.Add("Phóng to: " + roles[i].Name + "  (Ctrl+Alt+" + (i + 1) + ")", null, delegate { Focus(idx); }); }
            menu.Items.Add("-");
            menu.Items.Add("Đóng tất cả và thoát (Ctrl+Alt+Q)", null, delegate { CloseAll(); });
            tray.ContextMenuStrip = menu;
            tray.DoubleClick += delegate { TogglePanel(true); };

            foreach (var r in roles) r.Badge = new RoleBadge(r);
            badgeTimer.Tick += delegate { UpdateBadges(); };
            FillScenes();
            UpdateSceneCard();

            Shown += delegate
            {
                RegisterKeys();
                if (clickerBox.Checked) SetClicker(true);
                LaunchAll();
                badgeTimer.Start();
                if (notesBox.Checked) ShowNotes(true);
            };
            FormClosing += delegate (object s, FormClosingEventArgs e)
            {
                if (e.CloseReason == CloseReason.UserClosing) { e.Cancel = true; Hide(); tray.ShowBalloonTip(1500, "Morse — Trình diễn", "Vẫn chạy dưới khay. Ctrl+Alt+M để mở lại bảng.", ToolTipIcon.Info); return; }
                tray.Visible = false; for (int i = 0; i < 40; i++) Native.UnregisterHotKey(Handle, i);
            };
        }

        // ---------------- tiện ích giao diện ----------------
        RButton AddBtn(string text, string hint, int x, int y, int w, EventHandler click, int h = 48)
        {
            var b = new RButton { Text = text, Hint = hint, Location = new Point(x, y), Size = new Size(w, h) };
            b.Click += click; Controls.Add(b); return b;
        }
        void Check(CheckBox cb, string text, int x, int y, string key, string def, EventHandler changed)
        {
            cb.Text = text; cb.AutoSize = true; cb.Location = new Point(x, y); cb.ForeColor = UI.Ink; cb.Cursor = Cursors.Hand;
            cb.Checked = Get(key, def) == "1";
            cb.CheckedChanged += delegate { cfg[key] = cb.Checked ? "1" : "0"; SaveConfig(); };
            if (changed != null) cb.CheckedChanged += changed;
            Controls.Add(cb);
        }
        static int ParseInt(string s) { int v; return int.TryParse(s, out v) ? v : 0; }
        static int Clamp(int v, int a, int b) { return Math.Max(a, Math.Min(b, v)); }
        void TogglePanel(bool forceShow)
        {
            if (!forceShow && Visible && Native.GetForegroundWindow() == Handle) { Hide(); return; }
            Show(); WindowState = FormWindowState.Normal; Native.Activate(Handle);
        }
        void Say(string s) { status.Text = s; foreach (var c in cards) c.Invalidate(); }
        Screen Target { get { var all = Screen.AllScreens; return all[Clamp(screenBox.SelectedIndex, 0, all.Length - 1)]; } }

        // ---------------- cấu hình ----------------
        string Get(string k, string d) { string v; return cfg.TryGetValue(k, out v) && v != "" ? v : d; }
        void LoadConfig() { try { foreach (var line in File.ReadAllLines(ConfigFile, Encoding.UTF8)) { int p = line.IndexOf('='); if (p > 0) cfg[line.Substring(0, p).Trim()] = line.Substring(p + 1).Trim(); } } catch { } }
        void SaveConfig()
        {
            Directory.CreateDirectory(DataDir);
            var sb = new StringBuilder(); foreach (var kv in cfg) sb.AppendLine(kv.Key + "=" + kv.Value);
            File.WriteAllText(ConfigFile, sb.ToString(), Encoding.UTF8);
        }
        static string FindChrome()
        {
            foreach (var root in new[] { Microsoft.Win32.Registry.LocalMachine, Microsoft.Win32.Registry.CurrentUser })
                try { using (var k = root.OpenSubKey(@"SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\chrome.exe")) { var v = k == null ? null : k.GetValue("") as string; if (!string.IsNullOrEmpty(v) && File.Exists(v)) return v; } } catch { }
            foreach (var p in new[] {
                Environment.ExpandEnvironmentVariables(@"%ProgramFiles%\Google\Chrome\Application\chrome.exe"),
                Environment.ExpandEnvironmentVariables(@"%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"),
                Environment.ExpandEnvironmentVariables(@"%LocalAppData%\Google\Chrome\Application\chrome.exe") })
                if (File.Exists(p)) return p;
            return null;
        }

        // ---------------- kịch bản ----------------
        const string DefaultScript = @"# Kịch bản trình diễn Morse — sửa tùy ý, lưu lại rồi bấm ""Tải lại kịch bản"".
# Mỗi cảnh bắt đầu bằng dòng [Cảnh].
#   bo-cuc      : vai trò hiện trên màn hình, theo thứ tự ô (TieuDoan, DaiDoi, TrungDoi, HocVien).
#                 1 vai trò = toàn màn hình · 2 = chia đôi · 3 = một lớn hai nhỏ · 4 = bốn góc.
#   trang.X     : trang mở trong cửa sổ vai trò X khi vào cảnh (bỏ trống = giữ nguyên trang đang xem).
#   ghi-chu     : lời nhắc cho người trình bày (chỉ hiện trên bảng ghi chú).

[Cảnh]
ten = Mở đầu: một hệ thống, bốn cấp
bo-cuc = TieuDoan, DaiDoi, TrungDoi, HocVien
trang.TieuDoan = /manage/overview
trang.DaiDoi = /manage/overview
trang.TrungDoi = /manage
trang.HocVien = /account
ghi-chu = Bốn cấp dùng chung một hệ thống: tiểu đoàn, đại đội, trung đội, học viên. Mỗi cấp chỉ thấy và quản lý cấp ngay dưới mình. Dữ liệu đồng bộ tức thì.

[Cảnh]
ten = Tiểu đoàn: nhìn toàn cục các đại đội
bo-cuc = TieuDoan
trang.TieuDoan = /manage/overview
ghi-chu = Tiểu đoàn không phải quản lý từng học viên: chỉ số tuần so với tuần trước, so sánh các đại đội, khối Đại đội cần chú ý nêu thẳng đơn vị thiếu cán bộ, luyện ít, chính xác thấp.

[Cảnh]
ten = Đại đội: quản lý các trung đội
bo-cuc = DaiDoi
trang.DaiDoi = /manage/overview
ghi-chu = Đại đội thấy các trung đội của mình: biểu đồ 14 ngày, trung đội cần chú ý (chưa có cán bộ, chưa đặt chỉ tiêu…), học viên nổi bật, ký tự cả đơn vị hay sai. Bấm vào trung đội để xem chi tiết.

[Cảnh]
ten = Tạo tài khoản hàng loạt từ Excel
bo-cuc = DaiDoi
trang.DaiDoi = /manage/accounts
ghi-chu = Lập trung đội ngay trên thẻ đại đội. Nhập Excel chỉ cần họ tên: hệ thống tự tạo tên đăng nhập và mật khẩu tạm, sao chép một chạm, in phiếu phát; lần đầu đăng nhập bắt buộc đổi mật khẩu.

[Cảnh]
ten = Theo dõi học viên trực tiếp
bo-cuc = TrungDoi, HocVien
trang.TrungDoi = /manage
trang.HocVien = /learn
ghi-chu = Bên phải học viên mở bài học / luyện tập → bên trái chuyển sang Đang học trong vài giây, kèm đang học gì. Không cần học viên báo cáo.

[Cảnh]
ten = Giao bài kiểm tra tức thì
bo-cuc = TrungDoi, HocVien
trang.TrungDoi = /manage
trang.HocVien = /account
ghi-chu = Tích chọn học viên → Giao kiểm tra → máy học viên hiện thông báo ngay. Học viên bấm Làm bài. Đề chung cả đơn vị, đáp án nằm trên máy chủ, không lộ.

[Cảnh]
ten = Thu bài, chấm điểm, xem lại bài làm
bo-cuc = TrungDoi, HocVien
trang.TrungDoi = /manage/exams
ghi-chu = Mở bài vừa giao: tiến độ từng người (x/60 câu). Đóng bài → hệ thống thu và chấm ngay, máy học viên tự dừng. Mở chi tiết: từng câu đúng/sai, ký tự hay nhầm. Xuất Excel bảng điểm.

[Cảnh]
ten = Học viên: tiến bộ cá nhân và chỉ tiêu
bo-cuc = HocVien
trang.HocVien = /progress
ghi-chu = Học viên thấy chỉ tiêu trung đội đặt (phút/ngày, độ chính xác), tiến độ hôm nay, lịch sử, bài kiểm tra đã làm, ký tự cần luyện thêm, bảng xếp hạng.

[Cảnh]
ten = Trung đội: tổng quan, chỉ tiêu, báo cáo
bo-cuc = TrungDoi
trang.TrungDoi = /manage/overview
ghi-chu = Học viên cần chú ý (lâu chưa luyện, chính xác thấp, kiểm tra không đạt), đặt chỉ tiêu luyện tập, xuất báo cáo Excel nộp cấp trên.

[Cảnh]
ten = Tổng kết
bo-cuc = TieuDoan, DaiDoi, TrungDoi, HocVien
trang.TieuDoan = /manage/overview
trang.DaiDoi = /manage/overview
trang.TrungDoi = /manage/overview
trang.HocVien = /progress
ghi-chu = Một hệ thống, bốn cấp, số liệu thật thời gian thực: giảm việc giấy tờ, cán bộ nắm sát từng học viên, cấp trên nhìn được toàn cục.
";
        void LoadScript()
        {
            try
            {
                Directory.CreateDirectory(DataDir);
                if (!File.Exists(ScriptFile)) File.WriteAllText(ScriptFile, DefaultScript, new UTF8Encoding(true));
                var list = new List<Scene>(); Scene cur = null;
                foreach (var raw in File.ReadAllLines(ScriptFile, Encoding.UTF8))
                {
                    var line = raw.Trim();
                    if (line == "" || line.StartsWith("#") || line.StartsWith(";")) continue;
                    if (line.StartsWith("[")) { cur = new Scene(); list.Add(cur); continue; }
                    if (cur == null) continue;
                    int p = line.IndexOf('='); if (p <= 0) continue;
                    var k = line.Substring(0, p).Trim().ToLowerInvariant(); var v = line.Substring(p + 1).Trim();
                    if (k == "ten") cur.Name = v;
                    else if (k == "ghi-chu") cur.Note = v;
                    else if (k == "bo-cuc") foreach (var part in v.Split(',')) { int ri = RoleIndex(part.Trim()); if (ri >= 0 && !cur.Roles.Contains(ri)) cur.Roles.Add(ri); }
                    else if (k.StartsWith("trang.")) { int ri = RoleIndex(k.Substring(6)); if (ri >= 0) cur.Pages[ri] = v; }
                }
                scenes = list.FindAll(s => s.Roles.Count > 0);
            }
            catch (Exception ex) { scenes = new List<Scene>(); Say("Lỗi đọc kịch bản: " + ex.Message); }
            if (sceneIdx >= scenes.Count) sceneIdx = scenes.Count - 1;
        }
        int RoleIndex(string s) { s = s.Trim().ToLowerInvariant(); for (int i = 0; i < roles.Count; i++) if (roles[i].Key.ToLowerInvariant() == s) return i; return -1; }
        void EditScript() { LoadScript(); try { Process.Start("notepad.exe", "\"" + ScriptFile + "\""); } catch { } }
        void FillScenes()
        {
            sceneList.Items.Clear();
            for (int i = 0; i < scenes.Count; i++) sceneList.Items.Add((i + 1) + ". " + scenes[i].Name);
            if (sceneIdx >= 0 && sceneIdx < scenes.Count) sceneList.SelectedIndex = sceneIdx;
        }
        void DrawSceneItem(object sender, DrawItemEventArgs e)
        {
            if (e.Index < 0) return;
            bool cur = e.Index == sceneIdx;
            var bg = cur ? UI.Mix(UI.Brand, Color.White, 0.88) : Color.White;
            using (var b = new SolidBrush(bg)) e.Graphics.FillRectangle(b, e.Bounds);
            if (cur) using (var b = new SolidBrush(UI.Brand)) e.Graphics.FillRectangle(b, e.Bounds.X, e.Bounds.Y, 4, e.Bounds.Height);
            var s = scenes[e.Index];
            var who = new List<string>(); foreach (var r in s.Roles) who.Add(roles[r].Name);
            TextRenderer.DrawText(e.Graphics, sceneList.Items[e.Index].ToString(), new Font("Segoe UI", 9.5f, cur ? FontStyle.Bold : FontStyle.Regular), new Rectangle(e.Bounds.X + 10, e.Bounds.Y, e.Bounds.Width - 150, e.Bounds.Height), UI.Ink, TextFormatFlags.VerticalCenter | TextFormatFlags.EndEllipsis);
            TextRenderer.DrawText(e.Graphics, string.Join(" + ", who.ToArray()), new Font("Segoe UI", 8f), new Rectangle(e.Bounds.Right - 150, e.Bounds.Y, 144, e.Bounds.Height), UI.Muted, TextFormatFlags.VerticalCenter | TextFormatFlags.Right | TextFormatFlags.EndEllipsis);
        }
        void UpdateSceneCard()
        {
            if (sceneIdx < 0 || sceneIdx >= scenes.Count)
            {
                sceneHead.Text = scenes.Count + " CẢNH · CHƯA BẮT ĐẦU"; sceneTitle.Text = "Bấm \"Cảnh tiếp\" để bắt đầu";
                sceneNote.Text = "Mỗi cảnh tự xếp cửa sổ, tự mở đúng trang. Bật bảng ghi chú để xem lời nhắc khi nói.";
            }
            else
            {
                var s = scenes[sceneIdx];
                sceneHead.Text = "CẢNH " + (sceneIdx + 1) + " / " + scenes.Count; sceneTitle.Text = s.Name; sceneNote.Text = s.Note;
            }
            notes.Head = sceneHead.Text; notes.Title = sceneTitle.Text; notes.Note = sceneNote.Text;
            notes.Next = sceneIdx + 1 < scenes.Count ? scenes[sceneIdx + 1].Name : "— hết kịch bản —";
            notes.Invalidate();
            sceneList.Invalidate();
            if (sceneIdx >= 0 && sceneIdx < sceneList.Items.Count && sceneList.SelectedIndex != sceneIdx) sceneList.SelectedIndex = sceneIdx;
        }

        void GoScene(int idx, bool restartClock = false)
        {
            if (scenes.Count == 0) { Say("Kịch bản trống — bấm Sửa kịch bản."); return; }
            if (idx < 0) { Say("Đang ở cảnh đầu."); return; }
            if (idx >= scenes.Count) { Say("Đã hết kịch bản (" + scenes.Count + " cảnh)."); return; }
            if (black.Visible) black.Hide();
            sceneIdx = idx;
            if (restartClock || notes.Started == DateTime.MinValue) notes.Started = DateTime.Now;
            var s = scenes[idx];
            UpdateSceneCard();
            Scan();
            foreach (var ri in s.Roles) if (!Alive(roles[ri])) Launch(ri);
            // mở đúng trang trước (trang tải song song khi đang xếp cửa sổ)
            foreach (var kv in s.Pages) if (Alive(roles[kv.Key])) Cdp.Navigate(roles[kv.Key].Port, kv.Value);
            Arrange(s.Roles, "Cảnh " + (idx + 1));
            if (toastBox.Checked) toast.Flash(Target.Bounds, s.Name, "CẢNH " + (idx + 1) + " / " + scenes.Count);
        }

        // ---------------- cửa sổ Chrome: nhận diện theo hồ sơ ----------------
        readonly Dictionary<uint, string> pidRole = new Dictionary<uint, string>();
        void RefreshPids()
        {
            pidRole.Clear();
            try
            {
                var marker = System.IO.Path.Combine(DataDir, "ho-so").ToLowerInvariant();
                using (var q = new ManagementObjectSearcher("SELECT ProcessId, CommandLine FROM Win32_Process WHERE Name = 'chrome.exe'"))
                    foreach (ManagementObject o in q.Get())
                    {
                        var cmd = (o["CommandLine"] as string ?? "").ToLowerInvariant();
                        int at = cmd.IndexOf(marker); if (at < 0) continue;
                        var rest = cmd.Substring(at + marker.Length).TrimStart('\\', '/');
                        foreach (var r in roles) if (rest.StartsWith(r.Key.ToLowerInvariant())) { pidRole[(uint)Convert.ToInt32(o["ProcessId"])] = r.Key; break; }
                    }
            }
            catch { }
        }
        void Scan()
        {
            RefreshPids();
            var best = new Dictionary<string, KeyValuePair<IntPtr, long>>();
            Native.EnumWindows(delegate (IntPtr h, IntPtr l)
            {
                if (!Native.IsWindowVisible(h)) return true;
                var cls = new StringBuilder(64); Native.GetClassName(h, cls, 64);
                if (cls.ToString() != "Chrome_WidgetWin_1" || Native.GetWindowTextLength(h) == 0) return true;
                uint pid; Native.GetWindowThreadProcessId(h, out pid);
                string key; if (!pidRole.TryGetValue(pid, out key)) return true;
                var f = Native.Frame(h); long area = Native.IsIconic(h) ? 1 : (long)f.Width * f.Height;
                KeyValuePair<IntPtr, long> cur;
                if (!best.TryGetValue(key, out cur) || area > cur.Value) best[key] = new KeyValuePair<IntPtr, long>(h, area);
                return true;
            }, IntPtr.Zero);
            foreach (var r in roles)
            {
                KeyValuePair<IntPtr, long> w;
                if (best.TryGetValue(r.Key, out w)) { if (r.Hwnd != w.Key) { r.Hwnd = w.Key; r.Zoom = 0; } }
                else r.Hwnd = IntPtr.Zero;
            }
        }
        bool Alive(Role r) { return r.Hwnd != IntPtr.Zero && Native.IsWindow(r.Hwnd); }

        void Launch(int i)
        {
            var r = roles[i];
            if (Alive(r)) return;
            if (chrome == null) { MessageBox.Show("Không tìm thấy Google Chrome trên máy.", Text); return; }
            string profile = System.IO.Path.Combine(DataDir, "ho-so", r.Key);
            Directory.CreateDirectory(profile);
            string url = Get("url", "https://morse.buituantu.com").TrimEnd('/') + r.Path;
            var wa = Target.WorkingArea;
            var args = "--user-data-dir=\"" + profile + "\" --remote-debugging-port=" + r.Port + " --app=\"" + url + "\" --no-first-run --no-default-browser-check"
                + " --window-position=" + wa.X + "," + wa.Y + " --window-size=" + (wa.Width / 2) + "," + (wa.Height / 2);
            Process.Start(new ProcessStartInfo(chrome, args) { UseShellExecute = false });
            r.Zoom = 0;
            var until = DateTime.Now.AddSeconds(15);
            while (DateTime.Now < until) { Application.DoEvents(); Thread.Sleep(300); Scan(); if (Alive(r)) return; }
            Say("Chưa mở được cửa sổ " + r.Name + ".");
        }
        /// Cửa sổ mở từ bản cũ (chưa có cổng điều khiển) → khởi động lại một lần, vẫn giữ đăng nhập
        void EnsureControllable(int i)
        {
            var r = roles[i];
            if (!Alive(r) || Cdp.Ready(r.Port)) return;
            Say("Khởi động lại cửa sổ " + r.Name + " để điều khiển trang (vẫn giữ đăng nhập)…");
            Native.PostMessage(r.Hwnd, Native.WM_CLOSE, IntPtr.Zero, IntPtr.Zero);
            var until = DateTime.Now.AddSeconds(8);
            while (DateTime.Now < until) { Application.DoEvents(); Thread.Sleep(300); RefreshPids(); if (!pidRole.ContainsValue(r.Key)) break; }
            r.Hwnd = IntPtr.Zero;
            Launch(i);
        }
        void LaunchAll()
        {
            Say("Đang tìm / mở các cửa sổ…");
            Scan();
            bool opened = false;
            for (int i = 0; i < roles.Count; i++)
            {
                if (!Alive(roles[i])) { Launch(i); opened = true; }
                else if (!Cdp.Ready(roles[i].Port)) { EnsureControllable(i); opened = true; }
            }
            if (opened) Thread.Sleep(1500);
            if (sceneIdx >= 0) GoScene(sceneIdx); else ArrangeSelected();
            Say("Sẵn sàng. Ctrl+Alt+→ để bắt đầu cảnh " + (sceneIdx + 2 > scenes.Count ? scenes.Count : sceneIdx + 2) + ".");
        }

        // ---------------- xếp cửa sổ ----------------
        static void MoveExact(IntPtr h, Rectangle target)
        {
            Native.RECT win; Native.GetWindowRect(h, out win);
            var f = Native.Frame(h);
            int dl = f.Left - win.Left, dt = f.Top - win.Top, dr = win.Right - f.Right, db = win.Bottom - f.Bottom;
            Native.MoveWindow(h, target.X - dl, target.Y - dt, target.Width + dl + dr, target.Height + dt + db, true);
        }
        Rectangle Cell(int n, int k)
        {
            var wa = Target.WorkingArea;
            int w2 = wa.Width / 2, h2 = wa.Height / 2;
            if (n <= 1) return wa;
            if (n == 2) return new Rectangle(wa.X + k * w2, wa.Y, w2, wa.Height);
            if (n == 3) return k == 0 ? new Rectangle(wa.X, wa.Y, w2, wa.Height) : new Rectangle(wa.X + w2, wa.Y + (k - 1) * h2, w2, h2);
            return new Rectangle(wa.X + (k % 2) * w2, wa.Y + (k / 2) * h2, w2, h2);
        }
        string ModeKey(List<int> set) { var ks = new List<string>(); foreach (var i in set) ks.Add(roles[i].Key); return screenBox.SelectedIndex + ":" + string.Join("+", ks.ToArray()); }
        Rectangle RectFor(List<int> set, int k)
        {
            var v = Get("layout." + ModeKey(set) + "." + roles[set[k]].Key, "").Split(',');
            int x, y, w, h;
            if (v.Length == 4 && int.TryParse(v[0], out x) && int.TryParse(v[1], out y) && int.TryParse(v[2], out w) && int.TryParse(v[3], out h) && w > 100 && h > 100) return new Rectangle(x, y, w, h);
            return Cell(set.Count, k);
        }
        int ZoomFor(int n) { var cb = zoomBoxes[Clamp(n, 1, 4) - 1]; return ZoomLevels[cb.SelectedIndex < 0 ? 6 : cb.SelectedIndex]; }

        void SetZoom(Role r, int pct)
        {
            if (!Alive(r) || r.Zoom == pct) return;
            var until = DateTime.Now.AddMilliseconds(1500);   // chờ nhả Ctrl/Alt/Shift của phím tắt
            while (DateTime.Now < until && ((Native.GetAsyncKeyState(0x11) & 0x8000) != 0 || (Native.GetAsyncKeyState(0x12) & 0x8000) != 0 || (Native.GetAsyncKeyState(0x10) & 0x8000) != 0)) { Application.DoEvents(); Thread.Sleep(20); }
            Native.Activate(r.Hwnd); Thread.Sleep(80);
            if (Native.GetForegroundWindow() != r.Hwnd) return;
            int[] steps = { 25, 33, 50, 67, 75, 80, 90, 100, 110, 125, 150, 175, 200 };
            int from = Array.IndexOf(steps, 100), to = Array.IndexOf(steps, pct);
            if (to < 0) return;
            SendKeys.SendWait("^0");
            for (int s = from; s > to; s--) { SendKeys.SendWait("^-"); Thread.Sleep(25); }
            for (int s = from; s < to; s++) { SendKeys.SendWait("^="); Thread.Sleep(25); }
            r.Zoom = pct;
        }

        void Arrange(List<int> set, string label)
        {
            maximized = -1;
            Scan();
            var valid = new List<int>();
            foreach (var i in set) { if (!Alive(roles[i])) Launch(i); if (Alive(roles[i])) valid.Add(i); }
            if (valid.Count == 0) { Say("Chưa có cửa sổ nào để xếp."); return; }
            current = valid;
            for (int i = 0; i < roles.Count; i++) if (Alive(roles[i]) && !valid.Contains(i)) Native.ShowWindow(roles[i].Hwnd, Native.SW_MINIMIZE);
            for (int k = 0; k < valid.Count; k++)
            {
                var h = roles[valid[k]].Hwnd;
                if (Native.IsZoomed(h) || Native.IsIconic(h)) Native.ShowWindow(h, Native.SW_RESTORE);
                MoveExact(h, RectFor(valid, k));
            }
            int z = ZoomFor(valid.Count);
            foreach (var i in valid) SetZoom(roles[i], z);
            for (int k = valid.Count - 1; k >= 0; k--) Native.Activate(roles[valid[k]].Hwnd);
            var who = new List<string>(); foreach (var i in valid) who.Add(roles[i].Name);
            Say(label + ": " + string.Join(" + ", who.ToArray()) + " · cỡ chữ " + z + "%");
        }
        void ArrangeSelected()
        {
            var set = new List<int>();
            for (int i = 0; i < roles.Count; i++) if (roles[i].Show.Checked) set.Add(i);
            if (set.Count == 0) { Say("Hãy đánh dấu ít nhất một vai trò \"Trong bố cục\"."); return; }
            Arrange(set, "Đã xếp");
        }
        void ArrangePreset(int p)
        {
            var set = new List<int>(Presets[p]);
            for (int i = 0; i < roles.Count; i++) roles[i].Show.Checked = set.Contains(i);
            Arrange(set, PresetNames[p]);
        }
        void ArrangePair()
        {
            int a = pairA.SelectedIndex, b = pairB.SelectedIndex;
            if (a < 0 || b < 0 || a == b) { Say("Cặp cần hai vai trò khác nhau."); return; }
            Arrange(new List<int> { a, b }, "Cặp");
        }
        void ReapplyZoom()
        {
            if (maximized >= 0) { roles[maximized].Zoom = 0; SetZoom(roles[maximized], ZoomFor(1)); return; }
            int z = ZoomFor(current.Count);
            foreach (var i in current) { roles[i].Zoom = 0; SetZoom(roles[i], z); }
        }
        void Focus(int i)
        {
            var r = roles[i];
            Scan();
            if (!Alive(r)) Launch(i);
            if (!Alive(r)) return;
            if (maximized == i && Native.IsZoomed(r.Hwnd)) { Arrange(current.Count > 0 ? current : new List<int> { i }, "Về bố cục"); return; }
            if (black.Visible) black.Hide();
            Native.ShowWindow(r.Hwnd, Native.SW_MAXIMIZE);
            Native.Activate(r.Hwnd);
            maximized = i;
            SetZoom(r, ZoomFor(1));
            Say("Đang xem: " + r.Name + " — bấm lại Ctrl+Alt+" + (i + 1) + " để thu về.");
        }
        void ReloadPages()
        {
            var set = maximized >= 0 ? new List<int> { maximized } : current;
            int n = 0; foreach (var i in set) if (Alive(roles[i]) && Cdp.Reload(roles[i].Port)) n++;
            Say("Đã tải lại " + n + " trang.");
        }
        void SaveLayout()
        {
            if (maximized >= 0 || current.Count == 0) { Say("Hãy thu về bố cục (không phóng to) rồi mới lưu."); return; }
            foreach (var i in current)
            {
                var r = roles[i]; if (!Alive(r) || Native.IsIconic(r.Hwnd)) continue;
                var f = Native.Frame(r.Hwnd);
                cfg["layout." + ModeKey(current) + "." + r.Key] = f.X + "," + f.Y + "," + f.Width + "," + f.Height;
            }
            SaveConfig();
            Say("Đã lưu bố cục " + current.Count + " cửa sổ.");
        }
        void CloseAll()
        {
            badgeTimer.Stop();
            foreach (var r in roles) { if (r.Badge != null) r.Badge.Hide(); if (Alive(r)) Native.PostMessage(r.Hwnd, Native.WM_CLOSE, IntPtr.Zero, IntPtr.Zero); }
            tray.Visible = false;
            Application.Exit();
        }

        // ---------------- trình chiếu ----------------
        void ShowNotes(bool on)
        {
            if (notesBox.Checked != on) { notesBox.Checked = on; return; }
            if (on) { PlaceNotes(); notes.Show(); } else notes.Hide();
        }
        void PlaceNotes()
        {
            var all = Screen.AllScreens; var target = Target;
            Screen presenter = target;
            foreach (var s in all) if (s.DeviceName != target.DeviceName) { presenter = s; break; }
            var wa = presenter.WorkingArea;
            notes.Location = presenter == target ? new Point(wa.X + 16, wa.Bottom - notes.Height - 16) : new Point(wa.Right - notes.Width - 24, wa.Bottom - notes.Height - 24);
        }
        void ToggleBlack()
        {
            if (black.Visible) { black.Hide(); Say("Tiếp tục trình diễn."); return; }
            black.Bounds = Target.Bounds; black.Show(); Say("Màn hình đen — bấm Ctrl+Alt+B (hoặc sang cảnh) để tiếp tục.");
        }
        void SetClicker(bool on)
        {
            clickerOn = on;
            Native.UnregisterHotKey(Handle, 30); Native.UnregisterHotKey(Handle, 31);
            if (on)
            {
                bool ok = Native.RegisterHotKey(Handle, 30, 0, (uint)Keys.Next) & Native.RegisterHotKey(Handle, 31, 0, (uint)Keys.Prior);
                Say(ok ? "Bút trình chiếu: Next = cảnh tiếp, Back = cảnh trước. (Phím PageDown/PageUp đang dành cho trình diễn.)" : "Không bắt được phím PageDown/PageUp (ứng dụng khác đang dùng).");
            }
            else Say("Đã tắt chế độ bút trình chiếu.");
            if (clickerBox.Checked != on) clickerBox.Checked = on;
        }
        void ShowHelp()
        {
            MessageBox.Show(
                "KỊCH BẢN\n" +
                "  Ctrl+Alt+→   Cảnh tiếp (bút trình chiếu: Next)\n" +
                "  Ctrl+Alt+←   Cảnh trước (bút trình chiếu: Back)\n" +
                "  Ctrl+Alt+Home   Về cảnh 1, đặt lại đồng hồ\n\n" +
                "VAI TRÒ\n" +
                "  Ctrl+Alt+1..4   Phóng to Tiểu đoàn / Đại đội / Trung đội / Học viên (bấm lại: thu về)\n\n" +
                "BỐ CỤC\n" +
                "  Ctrl+Alt+5   4 vai trò          Ctrl+Alt+6   3 cấp cán bộ\n" +
                "  Ctrl+Alt+7   ĐĐ + TrĐ + HV      Ctrl+Alt+8   TĐ + ĐĐ\n" +
                "  Ctrl+Alt+9   Cặp tự chọn        Ctrl+Alt+0   Theo dấu tích\n" +
                "  Ctrl+Alt+S   Lưu bố cục\n\n" +
                "TRÌNH CHIẾU\n" +
                "  Ctrl+Alt+B   Màn hình đen (tạm dừng)\n" +
                "  Ctrl+Alt+N   Bảng ghi chú người trình bày\n" +
                "  Ctrl+Alt+R   Tải lại trang đang xem\n" +
                "  Ctrl+Alt+P   Bật / tắt bút trình chiếu\n" +
                "  Ctrl+Alt+M   Bảng điều khiển\n" +
                "  Ctrl+Alt+Q   Đóng tất cả và thoát",
                "Morse — phím tắt trình diễn", MessageBoxButtons.OK, MessageBoxIcon.Information);
        }

        // ---------------- nhãn vai trò bám theo cửa sổ ----------------
        void UpdateBadges()
        {
            foreach (var r in roles)
            {
                var b = r.Badge;
                if (!Alive(r) || Native.IsIconic(r.Hwnd) || !Native.IsWindowVisible(r.Hwnd)) { if (b.Visible) b.Hide(); continue; }
                var f = Native.Frame(r.Hwnd);
                bool full = Native.IsZoomed(r.Hwnd) || (current.Count == 1 && current[0] == roles.IndexOf(r));
                b.SetText((full ? "● ĐANG XEM: " : "") + r.Name.ToUpperInvariant());
                var pos = new Point(f.Left + (f.Width - b.Width) / 2, f.Top + 5);
                if (!b.Visible) { b.Show(); Native.SetOwner(b.Handle, r.Hwnd); }
                if (b.Location != pos) b.Location = pos;
            }
        }

        // ---------------- phím tắt toàn hệ thống ----------------
        void RegisterKeys()
        {
            uint mod = Native.MOD_CONTROL | Native.MOD_ALT | Native.MOD_NOREPEAT;
            var keys = new Dictionary<int, Keys> {
                { 0, Keys.D1 }, { 1, Keys.D2 }, { 2, Keys.D3 }, { 3, Keys.D4 }, { 4, Keys.D0 }, { 5, Keys.D9 },
                { 6, Keys.S }, { 7, Keys.R }, { 8, Keys.M }, { 9, Keys.Q },
                { 10, Keys.D5 }, { 11, Keys.D6 }, { 12, Keys.D7 }, { 13, Keys.D8 },
                { 14, Keys.Right }, { 15, Keys.Left }, { 16, Keys.Home }, { 17, Keys.N }, { 18, Keys.B }, { 19, Keys.H }, { 20, Keys.P },
            };
            var failed = new List<string>();
            foreach (var kv in keys) if (!Native.RegisterHotKey(Handle, kv.Key, mod, (uint)kv.Value)) failed.Add("Ctrl+Alt+" + kv.Value.ToString().Replace("D", ""));
            if (failed.Count > 0) Say("Phím tắt bị ứng dụng khác dùng: " + string.Join(", ", failed.ToArray()));
        }
        protected override void WndProc(ref Message m)
        {
            if (m.Msg == 0x0312)
            {
                int id = m.WParam.ToInt32();
                if (id >= 0 && id <= 3) Focus(id);
                else if (id == 4) ArrangeSelected();
                else if (id == 5) ArrangePair();
                else if (id == 6) SaveLayout();
                else if (id == 7) ReloadPages();
                else if (id == 8) TogglePanel(false);
                else if (id == 9) CloseAll();
                else if (id >= 10 && id <= 13) ArrangePreset(id - 10);
                else if (id == 14 || id == 30) GoScene(sceneIdx + 1);
                else if (id == 15 || id == 31) GoScene(sceneIdx - 1);
                else if (id == 16) GoScene(0, true);
                else if (id == 17) ShowNotes(!notes.Visible);
                else if (id == 18) ToggleBlack();
                else if (id == 19) ShowHelp();
                else if (id == 20) SetClicker(!clickerOn);
            }
            base.WndProc(ref m);
        }

        [STAThread]
        static void Main()
        {
            try { Native.SetProcessDPIAware(); } catch { }
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Application.Run(new MainForm());
        }
    }
}
