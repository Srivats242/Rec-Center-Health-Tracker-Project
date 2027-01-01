const express = require('express');
const MealService = require('./service');

const router = express.Router();

router.get('/', async (req,res,next)=>{
  try{
    const rows=await require('../db/pool').query('SELECT name, calories, meal_type, date FROM meals WHERE user_id=$1 ORDER BY id DESC LIMIT 100',[req.user.sub]);
    res.json({message:'Authenticated meals route',user:req.user,data:rows.rows});
  }catch(e){next(e)}
});

router.post('/', async (req, res) => {
  const { date, mealType, name, calories, protein, carbs, fat, notes } =
    req.body || {};

  if (!date || !mealType || !name) {
    return res
      .status(400)
      .json({ message: 'Missing required fields: date, mealType, name' });
  }

  try {
    const meal = await MealService.create(req.user.sub, {
      date,
      mealType,
      name,
      calories,
      protein,
      carbs,
      fat,
      notes,
    });
    return res.status(201).json(meal);
  } catch (err) {
    console.error('Failed to create meal:', err);
    return res.status(500).json({ message: 'Failed to create meal' });
  }
});

module.exports = router;