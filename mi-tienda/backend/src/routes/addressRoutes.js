import { Router } from 'express';
import { createAddress, deleteAddress, getAddresses, updateAddress } from '../controllers/addressController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { addressValidations, validate } from '../utils/validators.js';

const router = Router();

// Cada usuario gestiona solo sus propias direcciones
router.use(authenticate);

router.get('/', getAddresses);
router.post('/', addressValidations, validate, createAddress);
router.put('/:id', addressValidations, validate, updateAddress);
router.delete('/:id', deleteAddress);

export default router;
