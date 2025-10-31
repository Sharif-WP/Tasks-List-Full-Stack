const express = require('express');
const path = require('path');
const cors = require('cors');

// import db connection from database.js
const db = require('./database');

const app = express();
const PORT = 3000;

//middle ware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

// (connection handled by server/database.js)

//get all tasks
app.get('/api/tasks', (req, res) => {
    const query = 'SELECT * FROM tasks ORDER BY created_at DESC ';
    db.query(query, (err, results) =>{
        if(err){
            return res.status(500).json({error: err.message});

        }
        res.json(results);
    });
});

//Add new task
app.post('/api/tasks', (req, res) =>{
    const {title, description} = req.body;
    const query = 'INSERT INTO tasks (title, description) VALUES (?,?)';

    db.query(query, [title, description], (err, results) =>{
        if (err){
            return res.status(500).json({error:err.message});
        }
        res.json({id: results.insertId, title, description, status:'pending'});
    });

});

//update task status
app.put('/api/tasks/:id', (req, res) =>{
    const {id} = req.params;
    const {status} = req.body;
    const query = 'UPDATE tasks SET status = ? WHERE id = ?';

    db.query(query, [status, id], (err, results) =>{
        if(err){
            return res.status(500).json({error:err.message});
        }
        res.json({message: 'Task updated successfully'});
    });
});

//delete task
app.delete('/api/tasks/:id', (req, res) =>{
    const {id} = req.params;
    const query = 'DELETE FROM tasks WHERE id=?';

    db.query(query, [id], (err, results) =>{
        if(err){
            return res.status(500).json({error:err.message});
        }
        res.json({message: 'Task deleted successfully'});
    });
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});