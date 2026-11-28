const router = require('express').Router();
const c = require('../controllers/categoryController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.route('/').get(c.list).post(c.create);
router.delete('/:id', c.remove);

module.exports = router;
