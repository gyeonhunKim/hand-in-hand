using SkiaSharp;

namespace HandInHand.Services;

/// <summary>
/// Stores photos in a private folder that is NOT served as static files.
/// Every upload is re-encoded: rotated upright, resized, and written as a fresh
/// JPEG, which drops all metadata (EXIF GPS location, camera info).
/// </summary>
public class PhotoStore(IConfiguration config, IWebHostEnvironment env)
{
    public const long MaxUploadBytes = 10 * 1024 * 1024;
    private const int MaxSide = 1080;

    private string Folder
    {
        get
        {
            var folder = config["Photos:Folder"] ?? Path.Combine(env.ContentRootPath, "Data", "photos");
            Directory.CreateDirectory(folder);
            return folder;
        }
    }

    public async Task<string> SaveAsync(Stream input)
    {
        using var buffer = new MemoryStream();
        await input.CopyToAsync(buffer);
        buffer.Position = 0;

        using var codec = SKCodec.Create(buffer) ?? throw new InvalidDataException("That file is not a supported image.");
        using var decoded = SKBitmap.Decode(codec) ?? throw new InvalidDataException("That image could not be read.");
        using var upright = ApplyOrientation(decoded, codec.EncodedOrigin);

        var scale = Math.Min(1f, (float)MaxSide / Math.Max(upright.Width, upright.Height));
        var info = new SKImageInfo((int)(upright.Width * scale), (int)(upright.Height * scale));
        using var resized = upright.Resize(info, new SKSamplingOptions(SKCubicResampler.Mitchell)) ?? upright.Copy();

        using var image = SKImage.FromBitmap(resized);
        using var jpeg = image.Encode(SKEncodedImageFormat.Jpeg, 85);

        var fileName = $"{Guid.NewGuid():N}.jpg";
        await using var file = File.Create(Path.Combine(Folder, fileName));
        jpeg.SaveTo(file);
        return fileName;
    }

    public string? PathFor(string? fileName)
    {
        if (string.IsNullOrEmpty(fileName) || fileName != Path.GetFileName(fileName)) return null;
        var path = Path.Combine(Folder, fileName);
        return File.Exists(path) ? path : null;
    }

    public void Delete(string? fileName)
    {
        if (PathFor(fileName) is { } path) File.Delete(path);
    }

    /// <summary>
    /// Phones store rotation as an EXIF flag; bake it into the pixels.
    /// Each case maps a source pixel (x, y) to its upright position.
    /// </summary>
    private static SKBitmap ApplyOrientation(SKBitmap src, SKEncodedOrigin origin)
    {
        float w = src.Width, h = src.Height;
        // SKMatrix(scaleX, skewX, transX, skewY, scaleY, transY, 0, 0, 1):
        // x' = scaleX*x + skewX*y + transX,  y' = skewY*x + scaleY*y + transY
        SKMatrix? m = origin switch
        {
            SKEncodedOrigin.TopRight    => new SKMatrix(-1, 0, w,  0, 1, 0,  0, 0, 1), // mirror
            SKEncodedOrigin.BottomRight => new SKMatrix(-1, 0, w,  0, -1, h, 0, 0, 1), // 180°
            SKEncodedOrigin.BottomLeft  => new SKMatrix(1, 0, 0,   0, -1, h, 0, 0, 1), // flip
            SKEncodedOrigin.LeftTop     => new SKMatrix(0, 1, 0,   1, 0, 0,  0, 0, 1), // transpose
            SKEncodedOrigin.RightTop    => new SKMatrix(0, -1, h,  1, 0, 0,  0, 0, 1), // 90° clockwise
            SKEncodedOrigin.RightBottom => new SKMatrix(0, -1, h, -1, 0, w,  0, 0, 1), // transverse
            SKEncodedOrigin.LeftBottom  => new SKMatrix(0, 1, 0,  -1, 0, w,  0, 0, 1), // 270° clockwise
            _ => null,
        };
        if (m is null) return src.Copy();

        var swap = origin is SKEncodedOrigin.LeftTop or SKEncodedOrigin.RightTop or SKEncodedOrigin.RightBottom or SKEncodedOrigin.LeftBottom;
        var dst = new SKBitmap(swap ? src.Height : src.Width, swap ? src.Width : src.Height);
        using var canvas = new SKCanvas(dst);
        canvas.SetMatrix(m.Value);
        using var image = SKImage.FromBitmap(src);
        canvas.DrawImage(image, 0, 0, new SKSamplingOptions(SKFilterMode.Linear));
        return dst;
    }
}
