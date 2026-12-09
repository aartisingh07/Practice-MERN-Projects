import { useEffect, useRef, useState } from 'react';

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
];

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function App() {
  const fileInputRef = useRef(null);

  const [images, setImages] = useState([]);
  const [loadingGallery, setLoadingGallery] = useState(true);

  // Selected local file + preview state
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [title, setTitle] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [lightboxImage, setLightboxImage] = useState(null);

  // Fetch existing uploaded images from Express server
  useEffect(() => {
    fetch('/api/images')
      .then(async (res) => {
        const payload = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(payload.message || 'Failed to load uploaded images');
        }
        setImages(payload.data || []);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoadingGallery(false));
  }, []);

  // Create and revoke object URL for instant client-side preview
  useEffect(() => {
    if (!selectedFile) {
      setPreviewUrl('');
      return undefined;
    }

    const objectUrl = URL.createObjectURL(selectedFile);
    setPreviewUrl(objectUrl);

    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [selectedFile]);

  // Close lightbox on Escape key
  useEffect(() => {
    if (!lightboxImage) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setLightboxImage(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxImage]);

  const validateAndSelectFile = (file) => {
    setError('');
    setSuccessMsg('');
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError('Unsupported file format. Choose JPEG, PNG, WebP, GIF, or AVIF.');
      return;
    }

    if (file.size > MAX_BYTES) {
      setError('File is larger than 5 MB. Please choose a smaller image.');
      return;
    }

    setSelectedFile(file);
    if (!title) {
      setTitle(file.name.replace(/\.[^/.]+$/, ''));
    }
  };

  const handleClearSelection = () => {
    setSelectedFile(null);
    setTitle('');
    setError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleUpload = async (event) => {
    event.preventDefault();
    if (!selectedFile) {
      setError('Please select an image first.');
      return;
    }

    setUploading(true);
    setError('');
    setSuccessMsg('');

    try {
      const formData = new FormData();
      formData.append('image', selectedFile);
      formData.append('title', title.trim());

      const response = await fetch('/api/images/upload', {
        method: 'POST',
        body: formData,
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(
          payload.message ||
            `Upload failed (${response.status}). Ensure Express server is running on port 5000.`
        );
      }

      setImages((prev) => [payload.data, ...prev]);
      setSuccessMsg(`Uploaded "${payload.data.title}" successfully!`);
      handleClearSelection();
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id) => {
    setError('');
    setSuccessMsg('');
    try {
      const response = await fetch(`/api/images/${id}`, { method: 'DELETE' });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(payload.message || 'Failed to delete image');
      }
      setImages((prev) => prev.filter((img) => img.id !== id));
      if (lightboxImage?.id === id) {
        setLightboxImage(null);
      }
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="app-shell">
      <header className="top-bar">
        <div className="container top-bar__inner">
          <div className="brand">
            <span className="brand-mark">PD</span>
            <div>
              <h1 className="brand-title">PixelDrop</h1>
              <p className="brand-sub">Multer + React Image Upload &amp; Preview</p>
            </div>
          </div>

          <span className="count-pill">
            {images.length} {images.length === 1 ? 'Image' : 'Images'} Uploaded
          </span>
        </div>
      </header>

      <main className="container main-grid">
        {/* Upload & Live Preview Panel */}
        <section className="panel upload-panel" aria-label="Upload Image">
          <h2 className="panel-title">Upload &amp; Preview</h2>
          <p className="panel-sub">
            Select or drop an image (JPEG, PNG, WebP, GIF, AVIF up to 5 MB) to
            preview locally before saving to the Express server.
          </p>

          <form className="upload-form" onSubmit={handleUpload}>
            <div
              className={`dropzone ${isDragging ? 'is-dragging' : ''}`}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                validateAndSelectFile(e.dataTransfer.files?.[0]);
              }}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                className="sr-only"
                onChange={(e) => validateAndSelectFile(e.target.files?.[0])}
              />
              <span className="dropzone-icon">&#8682;</span>
              <p className="dropzone-label">
                {selectedFile
                  ? selectedFile.name
                  : 'Click to choose or drag & drop an image'}
              </p>
              <span className="dropzone-hint">
                {selectedFile
                  ? `${formatBytes(selectedFile.size)} • ${selectedFile.type}`
                  : 'Max size: 5 MB'}
              </span>
            </div>

            {previewUrl && (
              <div className="preview-box">
                <div className="preview-header">
                  <span>Live Preview</span>
                  <button
                    type="button"
                    className="link-btn"
                    onClick={handleClearSelection}
                  >
                    Clear
                  </button>
                </div>
                <img
                  src={previewUrl}
                  alt="Selected upload preview"
                  className="preview-img"
                />
              </div>
            )}

            <div className="field">
              <label htmlFor="image-title">Image Title (optional)</label>
              <input
                id="image-title"
                type="text"
                className="text-input"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Dashboard Screenshot"
              />
            </div>

            {error && <p className="alert alert-error">{error}</p>}
            {successMsg && <p className="alert alert-success">{successMsg}</p>}

            <button
              type="submit"
              className="btn btn-primary"
              disabled={!selectedFile || uploading}
            >
              {uploading ? 'Uploading...' : 'Upload to Server'}
            </button>
          </form>
        </section>

        {/* Uploaded Images Gallery */}
        <section className="panel gallery-panel" aria-label="Uploaded Gallery">
          <div className="gallery-header">
            <h2 className="panel-title">Uploaded Images</h2>
            <span className="mono-note">Served from /uploads</span>
          </div>

          {loadingGallery ? (
            <p className="muted-copy">Loading uploaded images...</p>
          ) : images.length === 0 ? (
            <div className="empty-gallery">
              <p>No images uploaded yet.</p>
              <span>Your uploaded images will appear here immediately.</span>
            </div>
          ) : (
            <div className="gallery-grid">
              {images.map((img) => (
                <article key={img.id} className="image-card">
                  <button
                    type="button"
                    className="thumb-btn"
                    onClick={() => setLightboxImage(img)}
                    aria-label={`Preview ${img.title}`}
                  >
                    <img
                      src={img.url}
                      alt={img.title}
                      className="thumb-img"
                      loading="lazy"
                    />
                  </button>

                  <div className="image-card__body">
                    <h3 className="image-title" title={img.title}>
                      {img.title}
                    </h3>
                    <p className="image-meta">
                      {formatBytes(img.size)} &bull;{' '}
                      {new Date(img.uploadedAt).toLocaleDateString()}
                    </p>
                    <div className="image-actions">
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => setLightboxImage(img)}
                      >
                        Preview
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDelete(img.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>

      {lightboxImage && (
        <div
          className="lightbox-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={lightboxImage.title}
          onClick={() => setLightboxImage(null)}
        >
          <div className="lightbox-card" onClick={(e) => e.stopPropagation()}>
            <div className="lightbox-top">
              <div>
                <h3>{lightboxImage.title}</h3>
                <span className="mono-note">
                  {lightboxImage.originalName} ({formatBytes(lightboxImage.size)})
                </span>
              </div>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setLightboxImage(null)}
              >
                Close &times;
              </button>
            </div>
            <img
              src={lightboxImage.url}
              alt={lightboxImage.title}
              className="lightbox-img"
            />
          </div>
        </div>
      )}
    </div>
  );
}
