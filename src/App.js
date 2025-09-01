import React, { useState } from 'react';
import { DndContext, closestCenter, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { arrayMove, SortableContext, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import mammoth from 'mammoth';
import html2pdf from 'html2pdf.js';

// Parse exercises from HTML produced by mammoth. The parser
// treats heading tags (H1–H3) as exercise titles and collects the
// following paragraphs as the description and the first image as a
// thumbnail. Returns an array of { id, title, description, image }.
function parseExercisesFromHtml(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const headings = doc.querySelectorAll('h1, h2, h3');
  const exercises = [];
  headings.forEach((heading, index) => {
    const title = heading.textContent.trim();
    const contentNodes = [];
    let sibling = heading.nextSibling;
    while (sibling && !['H1', 'H2', 'H3'].includes(sibling.nodeName)) {
      contentNodes.push(sibling);
      sibling = sibling.nextSibling;
    }
    let description = '';
    const images = [];
    contentNodes.forEach((node) => {
      // Collect all images either as the node itself or inside the node
      if (node.nodeName === 'IMG') {
        const src = node.getAttribute('src');
        if (src) images.push(src);
      } else if (typeof node.querySelectorAll === 'function') {
        const imgs = node.querySelectorAll('img');
        imgs.forEach((imgEl) => {
          const src = imgEl.getAttribute('src');
          if (src) images.push(src);
        });
      }
      // Accumulate paragraph text as description
      if (node.nodeName === 'P') {
        const text = node.textContent.trim();
        if (text) {
          description += text + '\n';
        }
      }
    });
    const image = images.length > 0 ? images[0] : null;
    exercises.push({ id: String(index), title, description: description.trim(), image, images });
  });
  return exercises;
}

// Component representing a single sortable exercise in the plan. Uses
// dnd-kit hooks to enable drag handles and apply transforms.
function SortableItem({ id, exercise, onRemove }) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    border: '1px solid #ddd',
    borderRadius: '4px',
    padding: '8px',
    marginBottom: '4px',
    backgroundColor: '#fff',
    display: 'flex',
    alignItems: 'flex-start',
    gap: '8px'
  };
  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      {/* Drag handle */}
      <span style={{ cursor: 'grab', paddingRight: '4px', userSelect: 'none' }}>☰</span>
      <div style={{ flex: 1 }}>
        <strong>{exercise.title}</strong>
        {exercise.description && (
          <p style={{ margin: '4px 0 0 0', fontSize: '0.85rem', whiteSpace: 'pre-line' }}>{exercise.description}</p>
        )}
        {exercise.images && exercise.images.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '4px' }}>
            {exercise.images.map((src, idx) => (
              <img
                key={idx}
                src={src}
                alt=""
                style={{ maxWidth: '100px', maxHeight: '100px' }}
              />
            ))}
          </div>
        )}
      </div>
      <button
        onClick={(e) => {
          e.stopPropagation();
          if (onRemove) onRemove(id);
        }}
        style={{ marginLeft: '8px' }}
      >
        Remove
      </button>
    </div>
  );
}

function App() {
  const [exercises, setExercises] = useState([]);
  const [search, setSearch] = useState('');
  const [plan, setPlan] = useState([]);

  // Configure sensors for dnd-kit. The pointer sensor activates after a small
  // movement to avoid accidental drags when clicking.
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    })
  );

  // Handler for file input changes. Reads the selected .docx file and
  // converts it to HTML using mammoth, then parses the exercises.
  const handleFile = async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    try {
      const arrayBuffer = await file.arrayBuffer();
      const { value: html } = await mammoth.convertToHtml({ arrayBuffer });
      const parsed = parseExercisesFromHtml(html);
      setExercises(parsed);
    } catch (err) {
      console.error('Error parsing document:', err);
      alert('Failed to parse the document. Please ensure it is a valid .docx file.');
    }
  };

  // Adds a selected exercise to the plan. Generates a unique key
  // for each entry so that multiple instances of the same exercise
  // can co‑exist and be sorted independently.
  const addExercise = (exercise) => {
    const planItem = { ...exercise, planId: `${exercise.id}-${Date.now()}` };
    setPlan((prev) => [...prev, planItem]);
  };

  // Removes an exercise from the plan by its planId
  const removeExercise = (planId) => {
    setPlan((items) => items.filter((item) => item.planId !== planId));
  };

  // Handles drag‑and‑drop reordering. When an item is dropped over
  // another, compute the new ordering via arrayMove.
  const handleDragEnd = (event) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    setPlan((items) => {
      const oldIndex = items.findIndex((item) => item.planId === active.id);
      const newIndex = items.findIndex((item) => item.planId === over.id);
      return arrayMove(items, oldIndex, newIndex);
    });
  };

  // Exports the plan section to a PDF using html2pdf.js. The PDF
  // generation happens entirely in the browser.
  const exportPDF = () => {
    const element = document.getElementById('plan-content');
    if (!element) return;
    const options = {
      margin: 10,
      filename: 'exercise_plan.pdf',
      html2canvas: { scale: 2 },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
    };
    html2pdf().set(options).from(element).save();
  };

  // Filter the exercise list based on the current search query. Search is
  // case‑insensitive and matches substrings within the title.
  const filteredExercises = exercises.filter((ex) =>
    ex.title.toLowerCase().includes(search.trim().toLowerCase())
  );

  return (
    <div style={{ padding: '16px', maxWidth: '900px', margin: 'auto' }}>
      <h1>Exercise Planner</h1>
      <label>
        Choose .docx file:
        <input type="file" onChange={handleFile} accept=".docx" />
      </label>
      {exercises.length > 0 && (
        <>
          <section style={{ marginTop: '24px' }}>
            <h2>Library</h2>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Type to search..."
              style={{ width: '100%', padding: '8px', marginBottom: '8px' }}
            />
            <div
              style={{
                maxHeight: '250px',
                overflowY: 'auto',
                backgroundColor: '#fff',
                border: '1px solid #ddd',
                borderRadius: '4px',
                padding: '8px',
              }}
            >
              {filteredExercises.map((ex) => (
                <div
                  key={ex.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '4px 0',
                    borderBottom: '1px dashed #eee',
                  }}
                >
                  <div style={{ flex: 1, marginRight: '8px' }}>
                    <strong>{ex.title}</strong>
                  </div>
                    <button
                      onClick={() => addExercise(ex)}
                      style={{ padding: '4px 8px' }}
                    >
                      Add
                    </button>
                </div>
              ))}
              {filteredExercises.length === 0 && <div>No exercises found.</div>}
            </div>
          </section>
          <section style={{ marginTop: '32px' }}>
            <h2>Your Plan</h2>
            <button onClick={exportPDF} disabled={plan.length === 0} style={{ marginBottom: '8px' }}>
              Export to PDF
            </button>
            <div id="plan-content">
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnd}
              >
                <SortableContext
                  items={plan.map((item) => item.planId)}
                  strategy={verticalListSortingStrategy}
                >
                  {plan.map((item) => (
                    <SortableItem key={item.planId} id={item.planId} exercise={item} onRemove={removeExercise} />
                  ))}
                </SortableContext>
              </DndContext>
              {plan.length === 0 && <p>Your plan is empty. Use the Add buttons above to populate it.</p>}
            </div>
          </section>
        </>
      )}
    </div>
  );
}

export default App;