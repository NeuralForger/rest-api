const express = require('express');
const router = express.Router();

let items = [];
let nextId = 1;

router.get('/', (req, res) => {
  res.json(items);
});

router.get('/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  const item = items.find(i => i.id === id);
  if (!item) return res.status(404).json({ error: 'Item not found' });
  res.json(item);
});

router.post('/', (req, res) => {
  const { name, data } = req.body;
  if (!name || typeof name !== 'string') {
    return res.status(400).json({ error: 'Invalid payload: "name" is required' });
  }
  const item = { id: nextId++, name, data: data || null };
  items.push(item);
  res.status(201).json(item);
});

router.put('/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  const { name, data } = req.body;
  const idx = items.findIndex(i => i.id === id);
  if (idx === -1) return res.status(404).json({ error: 'Item not found' });
  if (name && typeof name !== 'string') {
    return res.status(400).json({ error: 'Invalid payload: "name" must be a string' });
  }
  items[idx] = { ...items[idx], name: name ?? items[idx].name, data: data ?? items[idx].data };
  res.json(items[idx]);
});

router.delete('/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  const idx = items.findIndex(i => i.id === id);
  if (idx === -1) return res.status(404).json({ error: 'Item not found' });
  items.splice(idx, 1);
  res.status(204).send();
});

module.exports = router;
