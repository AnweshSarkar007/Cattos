using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Diagnostics;
using System.IO;
using System.Reflection;
using System.Runtime.InteropServices;
using Microsoft.Win32;
using System.Windows.Forms;

internal sealed class MisoDesktopPet : Form
{
    private const int WmHotKey = 0x0312;
    private const int ModControl = 0x0002;
    private const int ModShift = 0x0004;
    private const int HideHotKey = 1;
    private const int QuitHotKey = 2;
    private const int PetWidth = 192;
    private const int PetHeight = 208;

    [DllImport("user32.dll", SetLastError = true)]
    private static extern bool RegisterHotKey(IntPtr window, int id, int modifiers, int key);
    [DllImport("user32.dll", SetLastError = true)]
    private static extern bool UnregisterHotKey(IntPtr window, int id);

    private readonly Dictionary<string, Bitmap[]> frames = new Dictionary<string, Bitmap[]>();
    private readonly Timer timer = new Timer();
    private readonly Random random = new Random();
    private readonly ContextMenuStrip menu = new ContextMenuStrip();
    private string state = "idle";
    private int frameIndex;
    private int destinationX;
    private bool walking;
    private bool reacting;
    private bool mouseDown;
    private bool dragging;
    private Point dragOrigin;
    private Point dragOffset;
    private DateTime nextWalkAt = DateTime.Now.AddMilliseconds(1400);
    private DateTime reactionEndsAt;
    private DateTime nextFrameAt = DateTime.Now;

    private MisoDesktopPet()
    {
        LoadFrames();
        Text = "Miso Desktop Pet";
        FormBorderStyle = FormBorderStyle.None;
        ShowInTaskbar = false;
        StartPosition = FormStartPosition.Manual;
        AutoScaleMode = AutoScaleMode.None;
        ClientSize = new Size(PetWidth, PetHeight);
        BackColor = Color.Magenta;
        TransparencyKey = Color.Magenta;
        TopMost = true;
        DoubleBuffered = true;
        SetStyle(ControlStyles.AllPaintingInWmPaint | ControlStyles.UserPaint | ControlStyles.OptimizedDoubleBuffer, true);

        Screen screen = Screen.PrimaryScreen;
        Rectangle work = screen.WorkingArea;
        Location = new Point(work.Right - Width - 24, work.Bottom - Height - 12);
        SetState("idle");

        menu.Items.Add("Quit Miso", null, delegate { Close(); });
        ContextMenuStrip = menu;
        MouseDown += OnPetMouseDown;
        MouseMove += OnPetMouseMove;
        MouseUp += OnPetMouseUp;

        timer.Interval = 35;
        timer.Tick += OnTick;
        timer.Start();
    }

    private void LoadFrames()
    {
        string[] states = { "idle", "waving", "running-left", "running-right" };
        int[] counts = { 6, 4, 8, 8 };
        Assembly assembly = Assembly.GetExecutingAssembly();
        for (int s = 0; s < states.Length; s++)
        {
            Bitmap[] images = new Bitmap[counts[s]];
            for (int i = 0; i < counts[s]; i++)
            {
                string resource = "MisoFrames." + states[s] + "." + i.ToString("00");
                using (Stream stream = assembly.GetManifestResourceStream(resource))
                {
                    if (stream == null) throw new InvalidOperationException("Missing embedded sprite frame: " + resource);
                    using (Bitmap source = new Bitmap(stream)) images[i] = new Bitmap(source);
                }
            }
            frames.Add(states[s], images);
        }
    }

    private void SetState(string next)
    {
        state = next;
        frameIndex = 0;
        nextFrameAt = DateTime.Now.AddMilliseconds(FrameDelay());
        UpdateHitRegion();
        Invalidate();
    }

    private int FrameDelay()
    {
        if (state.StartsWith("running")) return 105;
        if (state == "waving") return 145;
        return 185;
    }

    private void UpdateHitRegion()
    {
        Bitmap image = frames[state][frameIndex];
        using (GraphicsPath path = new GraphicsPath())
        {
            for (int y = 0; y < image.Height; y++)
            {
                int x = 0;
                while (x < image.Width)
                {
                    while (x < image.Width && image.GetPixel(x, y).A < 20) x++;
                    int start = x;
                    while (x < image.Width && image.GetPixel(x, y).A >= 20) x++;
                    if (x > start) path.AddRectangle(new Rectangle(start, y, x - start, 1));
                }
            }
            Region = new Region(path);
        }
    }

    private void OnTick(object sender, EventArgs e)
    {
        DateTime now = DateTime.Now;
        if (now >= nextFrameAt)
        {
            frameIndex = (frameIndex + 1) % frames[state].Length;
            nextFrameAt = now.AddMilliseconds(FrameDelay());
            UpdateHitRegion();
            Invalidate();
            if (reacting && now >= reactionEndsAt)
            {
                reacting = false;
                SetState("idle");
            }
        }

        if (dragging) return;
        if (reacting) return;
        if (!walking && now >= nextWalkAt) StartWalk();
        if (!walking) return;

        Rectangle area = Screen.FromRectangle(Bounds).WorkingArea;
        int midpoint = area.Left + area.Width / 2;
        destinationX = destinationX == 0 ? (Left < midpoint ? area.Right - Width - 8 : area.Left + 8) : destinationX;
        int dx = destinationX - Left;
        int targetY = area.Bottom - Height - 12;
        int dy = targetY - Top;
        int nextX = Left + Math.Sign(dx) * Math.Min(Math.Abs(dx), 5);
        int nextY = Top + Math.Sign(dy) * Math.Min(Math.Abs(dy), 5);
        Location = new Point(nextX, nextY);

        if (Math.Abs(dx) <= 5 && Math.Abs(dy) <= 5)
        {
            Location = new Point(destinationX, targetY);
            destinationX = 0;
            walking = false;
            SetState("idle");
            nextWalkAt = now.AddMilliseconds(random.Next(1000, 3401));
        }
    }

    private void StartWalk()
    {
        Rectangle area = Screen.FromRectangle(Bounds).WorkingArea;
        int midpoint = area.Left + area.Width / 2;
        destinationX = Left < midpoint ? area.Right - Width - 8 : area.Left + 8;
        walking = true;
        SetState(destinationX >= Left ? "running-right" : "running-left");
    }

    private void OnPetMouseDown(object sender, MouseEventArgs e)
    {
        if (e.Button != MouseButtons.Left) return;
        mouseDown = true;
        dragging = false;
        dragOrigin = Cursor.Position;
        dragOffset = new Point(Cursor.Position.X - Left, Cursor.Position.Y - Top);
        Capture = true;
    }

    private void OnPetMouseMove(object sender, MouseEventArgs e)
    {
        if (!mouseDown) return;
        Point cursor = Cursor.Position;
        if (!dragging && Math.Abs(cursor.X - dragOrigin.X) + Math.Abs(cursor.Y - dragOrigin.Y) > 5)
        {
            dragging = true;
            walking = false;
            reacting = false;
            destinationX = 0;
            SetState("idle");
        }
        if (dragging) Location = new Point(cursor.X - dragOffset.X, cursor.Y - dragOffset.Y);
    }

    private void OnPetMouseUp(object sender, MouseEventArgs e)
    {
        if (e.Button != MouseButtons.Left || !mouseDown) return;
        mouseDown = false;
        Capture = false;
        if (dragging)
        {
            dragging = false;
            nextWalkAt = DateTime.Now.AddMilliseconds(1700);
            return;
        }

        walking = false;
        reacting = true;
        reactionEndsAt = DateTime.Now.AddMilliseconds(650);
        nextWalkAt = DateTime.Now.AddMilliseconds(1700);
        SetState("waving");
    }

    protected override void OnPaint(PaintEventArgs e)
    {
        base.OnPaint(e);
        Bitmap image = frames[state][frameIndex];
        Point cursor = Cursor.Position;
        double leanX = Math.Max(-1.0, Math.Min(1.0, (cursor.X - (Left + Width / 2.0)) / 900.0)) * 9.0;
        double leanY = Math.Max(-1.0, Math.Min(1.0, (cursor.Y - (Top + Height / 2.0)) / 650.0)) * 5.0;
        bool faceLeft = !state.StartsWith("running") && cursor.X < Left + Width / 2;
        GraphicsState saved = e.Graphics.Save();
        e.Graphics.CompositingMode = CompositingMode.SourceOver;
        e.Graphics.InterpolationMode = InterpolationMode.HighQualityBicubic;
        e.Graphics.TranslateTransform((float)leanX, (float)leanY);
        if (faceLeft)
        {
            e.Graphics.TranslateTransform(Width, 0);
            e.Graphics.ScaleTransform(-1, 1);
        }
        e.Graphics.DrawImage(image, new Rectangle(0, 0, Width, Height));
        e.Graphics.Restore(saved);
    }

    protected override void OnHandleCreated(EventArgs e)
    {
        base.OnHandleCreated(e);
        RegisterHotKey(Handle, HideHotKey, ModControl | ModShift, (int)Keys.H);
        RegisterHotKey(Handle, QuitHotKey, ModControl | ModShift, (int)Keys.Q);
    }

    protected override void WndProc(ref Message m)
    {
        if (m.Msg == WmHotKey)
        {
            int id = m.WParam.ToInt32();
            if (id == HideHotKey)
            {
                if (Visible) Hide(); else Show();
            }
            else if (id == QuitHotKey) Close();
        }
        base.WndProc(ref m);
    }

    protected override void OnFormClosed(FormClosedEventArgs e)
    {
        UnregisterHotKey(Handle, HideHotKey);
        UnregisterHotKey(Handle, QuitHotKey);
        timer.Stop();
        foreach (Bitmap[] images in frames.Values)
            foreach (Bitmap image in images) image.Dispose();
        menu.Dispose();
        base.OnFormClosed(e);
    }

    [STAThread]
    private static void Main(string[] args)
    {
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        if (args.Length > 0 && String.Equals(args[0], "--uninstall", StringComparison.OrdinalIgnoreCase))
        {
            Uninstall();
            return;
        }
        Application.Run(new MisoDesktopPet());
    }

    private static void Uninstall()
    {
        DialogResult answer = MessageBox.Show("Remove Miso Desktop Pet from this PC?", "Uninstall Miso Desktop Pet", MessageBoxButtons.YesNo, MessageBoxIcon.Question);
        if (answer != DialogResult.Yes) return;

        string appDirectory = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Programs", "Miso Desktop Pet");
        string desktopLink = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory), "Miso Desktop Pet.lnk");
        string startMenuLink = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.StartMenu), "Programs", "Miso Desktop Pet.lnk");
        try
        {
            if (File.Exists(desktopLink)) File.Delete(desktopLink);
            if (File.Exists(startMenuLink)) File.Delete(startMenuLink);
            Registry.CurrentUser.DeleteSubKeyTree("Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\MisoDesktopPet", false);
            string command = "/c ping 127.0.0.1 -n 3 > nul & rmdir /s /q \"" + appDirectory + "\"";
            Process.Start(new ProcessStartInfo("cmd.exe", command) { CreateNoWindow = true, WindowStyle = ProcessWindowStyle.Hidden, UseShellExecute = false });
        }
        catch (Exception ex)
        {
            MessageBox.Show("Miso could not be fully removed: " + ex.Message, "Uninstall Miso Desktop Pet", MessageBoxButtons.OK, MessageBoxIcon.Error);
        }
    }
}
