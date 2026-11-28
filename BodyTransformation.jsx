import React, { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import {
  clearAllTransformationPhotos,
  deleteTransformationPhoto,
  listTransformationPhotos
} from '../engine/storage.js';

export default function BodyTransformation() {
  const [photos, setPhotos] = useState([]);
  const [compareA, setCompareA] = useState('');
  const [compareB, setCompareB] = useState('');

  async function refresh() {
    const list = await listTransformationPhotos();
    setPhotos(list);
    if (list.length >= 2) {
      setCompareA(list[0].id);
      setCompareB(list[list.length - 1].id);
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  async function handleDeleteOne(id) {
    if (!confirm('Delete this progress photo?')) return;
    await deleteTransformationPhoto(id);
    refresh();
  }

  async function handleDeleteAll() {
    if (!confirm('Delete your entire private transformation photo history?')) return;
    await clearAllTransformationPhotos();
    refresh();
  }

  const photoA = photos.find((p) => p.id === compareA);
  const photoB = photos.find((p) => p.id === compareB);

  return (
    <div className="section">
      <div className="heading">
        <h2>Body Transformation</h2>
        <span className="tag">LOCAL & PRIVATE</span>
      </div>
      <p className="muted">
        New photos unlock only after completing a workout. Stored strictly on your device.
      </p>

      {photos.length === 0 ? (
        <div className="notice">No transformation photos recorded yet. Complete a workout to unlock optional post-workout capture.</div>
      ) : (
        <>
          {photos.length >= 2 && photoA && photoB && (
            <div className="chartCard mb12">
              <span className="eyebrow">SIDE-BY-SIDE COMPARISON</span>
              <div className="grid2 mt8">
                <div>
                  <small className="muted">INITIAL PROGRESS</small>
                  <img src={photoA.dataUrl} alt="Initial" className="compareImg" />
                  <small className="muted">{photoA.date}</small>
                </div>
                <div>
                  <small className="muted">CURRENT PROGRESS</small>
                  <img src={photoB.dataUrl} alt="Current" className="compareImg" />
                  <small className="muted">{photoB.date}</small>
                </div>
              </div>
            </div>
          )}

          <div className="photoGrid">
            {photos.map((p) => (
              <div key={p.id} className="photoTile">
                <img src={p.dataUrl} alt={p.date} />
                <div className="photoMeta">
                  <b>{p.date}</b>
                  <small>{p.workoutName}</small>
                  {p.note && <small>{p.note}</small>}
                </div>
                <button className="iconBtn" onClick={() => handleDeleteOne(p.id)} title="Delete photo">
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>

          <button className="secondary mt12" onClick={handleDeleteAll}>
            DELETE ALL TRANSFORMATION PHOTOS
          </button>
        </>
      )}
    </div>
  );
}
