import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import TopBar from '../components/TopBar';
import api from '../api/axios';

export default function Upload() {
  const [file, setFile] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [status, setStatus] = useState(null); // { type: 'error'|'success', message }
  const [loading, setLoading] = useState(false);
  const inputRef = useRef(null);
  const navigate = useNavigate();

  function pickFile(f) {
    if (!f) return;
    if (!f.name.endsWith('.json')) {
      setStatus({ type: 'error', message: 'Please select the watch-history.json file (JSON format, not HTML).' });
      return;
    }
    setFile(f);
    setStatus(null);
  }

  async function handleUpload() {
    if (!file) return;
    setLoading(true);
    setStatus({ type: 'info', message: 'Uploading and enriching your history — this can take a minute for large files…' });

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await api.post('/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setStatus({
        type: 'success',
        message: `Done. Saved ${res.data.savedRecords} watch records across ${res.data.uniqueVideos} unique videos.`,
      });
      setTimeout(() => navigate('/dashboard'), 1200);
    } catch (err) {
      setStatus({
        type: 'error',
        message: err.response?.data?.error || 'Upload failed. Please try again.',
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="app-shell">
      <TopBar />
      <div className="upload-wrap">
        <h1>Import your watch history</h1>
        <p>YouTube doesn't expose watch history through its API, so we read it from your Google Takeout export.</p>

        <ol className="steps">
          <li>
            Go to{' '}
            <a href="https://takeout.google.com" target="_blank" rel="noreferrer">
              takeout.google.com
            </a>{' '}
            and deselect everything except <strong>YouTube and YouTube Music</strong>
          </li>
          <li>
            Click "All YouTube data included", then keep only <strong>history</strong>
          </li>
          <li>
            Set export type to <strong>JSON</strong>, export, then unzip and locate <strong>watch-history.json</strong>
          </li>
          <li>Drop that file below</li>
        </ol>

        <div
          className={`dropzone ${dragging ? 'dragging' : ''}`}
          onClick={() => inputRef.current.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            pickFile(e.dataTransfer.files[0]);
          }}
        >
          <div>Click to browse, or drag watch-history.json here</div>
          {file && <div className="filename">{file.name}</div>}
          <input
            ref={inputRef}
            type="file"
            accept=".json"
            onChange={(e) => pickFile(e.target.files[0])}
          />
        </div>

        <button className="primary-btn" disabled={!file || loading} onClick={handleUpload}>
          {loading ? 'Processing…' : 'Upload & analyze'}
        </button>

        {status && <div className={`status-line ${status.type}`}>{status.message}</div>}
      </div>
    </div>
  );
}
