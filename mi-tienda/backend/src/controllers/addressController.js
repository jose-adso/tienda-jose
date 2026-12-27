import * as addresses from '../services/addressService.js';
import { pickAddress } from '../utils/validators.js';

export const getAddresses = async (req, res, next) => {
  try {
    res.status(200).json({ success: true, data: { addresses: await addresses.listAddresses(req.user.id) } });
  } catch (error) {
    next(error);
  }
};

export const createAddress = async (req, res, next) => {
  try {
    const address = await addresses.createAddress(req.user.id, pickAddress(req.body), req.body.isDefault);
    res.status(201).json({ success: true, message: 'Dirección guardada', data: { address } });
  } catch (error) {
    next(error);
  }
};

export const updateAddress = async (req, res, next) => {
  try {
    const address = await addresses.updateAddress(req.user.id, req.params.id, pickAddress(req.body), req.body.isDefault);
    res.status(200).json({ success: true, message: 'Dirección actualizada', data: { address } });
  } catch (error) {
    next(error);
  }
};

export const deleteAddress = async (req, res, next) => {
  try {
    await addresses.deleteAddress(req.user.id, req.params.id);
    res.status(200).json({ success: true, message: 'Dirección eliminada' });
  } catch (error) {
    next(error);
  }
};
