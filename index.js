const express = require('express');
const mongoose = require('mongoose');

const app = express();
app.use(express.json());

// Serve frontend static files from /public
app.use(express.static('public'));

// MongoDB connection (default to localhost). Set MONGODB_URI env var to override.
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/crud_demo';
mongoose.connect(MONGODB_URI, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(() => console.log('Connected to MongoDB'))
  .catch(err => console.error('MongoDB connection error:', err));

const recordSchema = new mongoose.Schema({
  name: { type: String, required: true },
  dept: { type: String, required: true },
  age: { type: Number, required: true },
  year: { type: Number, required: true }
}, { timestamps: true });

const Record = mongoose.model('Record', recordSchema);

// Fallback in-memory data when MongoDB isn't available (keeps UI usable)
let fallbackRecords = [
  { id: 1, name: 'Alice', dept: 'CS', age: 21, year: 2022 },
  { id: 2, name: 'Bob', dept: 'Math', age: 22, year: 2021 },
  { id: 3, name: 'Carol', dept: 'Physics', age: 20, year: 2023 },
  { id: 4, name: 'Dave', dept: 'Engineering', age: 23, year: 2020 },
  { id: 5, name: 'Eve', dept: 'Biology', age: 22, year: 2024 }
];
let fallbackNextId = 6;

function validateRecord(body) {
  const { name, dept, age } = body;
  if (!name || typeof name !== 'string') return 'Invalid or missing "name"';
  if (!dept || typeof dept !== 'string') return 'Invalid or missing "dept"';
  if (age === undefined || typeof age !== 'number' || !Number.isInteger(age) || age < 0) return 'Invalid or missing "age" (non-negative integer)';
  const { year } = body;
  if (year === undefined || typeof year !== 'number' || !Number.isInteger(year) || year < 0) return 'Invalid or missing "year" (non-negative integer)';
  return null;
}

app.get('/records', async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) return res.json(fallbackRecords);
    const recs = await Record.find().lean();
    res.json(recs);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch records' });
  }
});

app.get('/records/:id', async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      const id = Number(req.params.id);
      const rec = fallbackRecords.find(r => r.id === id);
      if (!rec) return res.status(404).json({ error: 'Record not found' });
      return res.json(rec);
    }
    const rec = await Record.findById(req.params.id);
    if (!rec) return res.status(404).json({ error: 'Record not found' });
    res.json(rec);
  } catch (err) {
    console.error(err);
    res.status(400).json({ error: 'Invalid id' });
  }
});

app.post('/records', async (req, res) => {
  const err = validateRecord(req.body);
  if (err) return res.status(400).json({ error: err });
  try {
    if (mongoose.connection.readyState !== 1) {
      const { name, dept, age, year } = req.body;
      const rec = { id: fallbackNextId++, name, dept, age, year };
      fallbackRecords.push(rec);
      return res.status(201).json(rec);
    }
    const rec = new Record(req.body);
    await rec.save();
    res.status(201).json(rec);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Failed to create record' });
  }
});

app.put('/records/:id', async (req, res) => {
  const { name, dept, age, year } = req.body;
  if (name !== undefined && typeof name !== 'string') return res.status(400).json({ error: 'Invalid "name"' });
  if (dept !== undefined && typeof dept !== 'string') return res.status(400).json({ error: 'Invalid "dept"' });
  if (age !== undefined && (typeof age !== 'number' || !Number.isInteger(age) || age < 0)) return res.status(400).json({ error: 'Invalid "age"' });
  if (year !== undefined && (typeof year !== 'number' || !Number.isInteger(year) || year < 0)) return res.status(400).json({ error: 'Invalid "year"' });
  try {
    if (mongoose.connection.readyState !== 1) {
      const id = Number(req.params.id);
      const idx = fallbackRecords.findIndex(r => r.id === id);
      if (idx === -1) return res.status(404).json({ error: 'Record not found' });
      fallbackRecords[idx] = { ...fallbackRecords[idx], name: name ?? fallbackRecords[idx].name, dept: dept ?? fallbackRecords[idx].dept, age: age ?? fallbackRecords[idx].age, year: year ?? fallbackRecords[idx].year };
      return res.json(fallbackRecords[idx]);
    }
    const updated = await Record.findByIdAndUpdate(req.params.id, { name, dept, age, year }, { new: true, runValidators: true });
    if (!updated) return res.status(404).json({ error: 'Record not found' });
    res.json(updated);
  } catch (e) {
    console.error(e);
    res.status(400).json({ error: 'Invalid id or payload' });
  }
});

app.delete('/records/:id', async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      const id = Number(req.params.id);
      const idx = fallbackRecords.findIndex(r => r.id === id);
      if (idx === -1) return res.status(404).json({ error: 'Record not found' });
      fallbackRecords.splice(idx, 1);
      return res.status(204).send();
    }
    const del = await Record.findByIdAndDelete(req.params.id);
    if (!del) return res.status(404).json({ error: 'Record not found' });
    res.status(204).send();
  } catch (e) {
    console.error(e);
    res.status(400).json({ error: 'Invalid id' });
  }
});

// Patch a single record's name and/or dept
app.patch('/records/:id', async (req, res) => {
  const { name, dept, year } = req.body;
  if (name === undefined && dept === undefined) {
    return res.status(400).json({ error: 'Provide "name" or "dept" to update' });
  }
  if (name !== undefined && typeof name !== 'string') return res.status(400).json({ error: 'Invalid "name"' });
  if (dept !== undefined && typeof dept !== 'string') return res.status(400).json({ error: 'Invalid "dept"' });
  if (year !== undefined && (typeof year !== 'number' || !Number.isInteger(year) || year < 0)) return res.status(400).json({ error: 'Invalid "year"' });
  try {
    if (mongoose.connection.readyState !== 1) {
      const id = Number(req.params.id);
      const idx = fallbackRecords.findIndex(r => r.id === id);
      if (idx === -1) return res.status(404).json({ error: 'Record not found' });
      fallbackRecords[idx] = { ...fallbackRecords[idx], name: name ?? fallbackRecords[idx].name, dept: dept ?? fallbackRecords[idx].dept, year: year ?? fallbackRecords[idx].year };
      return res.json(fallbackRecords[idx]);
    }
    const updated = await Record.findByIdAndUpdate(req.params.id, { $set: { ...(name !== undefined ? { name } : {}), ...(dept !== undefined ? { dept } : {}), ...(year !== undefined ? { year } : {}) } }, { new: true, runValidators: true });
    if (!updated) return res.status(404).json({ error: 'Record not found' });
    res.json(updated);
  } catch (e) {
    console.error(e);
    res.status(400).json({ error: 'Invalid id or payload' });
  }
});

// Bulk update all records' name and/or dept
app.patch('/records', async (req, res) => {
  const { name, dept, year } = req.body;
  if (name === undefined && dept === undefined && year === undefined) {
    return res.status(400).json({ error: 'Provide "name", "dept" or "year" to update' });
  }
  if (name !== undefined && typeof name !== 'string') return res.status(400).json({ error: 'Invalid "name"' });
  if (dept !== undefined && typeof dept !== 'string') return res.status(400).json({ error: 'Invalid "dept"' });
  if (year !== undefined && (typeof year !== 'number' || !Number.isInteger(year) || year < 0)) return res.status(400).json({ error: 'Invalid "year"' });
  try {
    if (mongoose.connection.readyState !== 1) {
      fallbackRecords = fallbackRecords.map(r => ({ ...r, name: name ?? r.name, dept: dept ?? r.dept, year: year ?? r.year }));
      return res.json(fallbackRecords);
    }
    const update = {};
    if (name !== undefined) update.name = name;
    if (dept !== undefined) update.dept = dept;
    if (year !== undefined) update.year = year;
    await Record.updateMany({}, { $set: update });
    const recs = await Record.find().lean();
    res.json(recs);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Bulk update failed' });
  }
});
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal Server Error' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server listening on port ${PORT}`));
