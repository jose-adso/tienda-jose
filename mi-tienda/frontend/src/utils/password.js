// Mismas reglas que strongPassword en el backend
export const passwordRules = [
  { text: 'Mínimo 8 caracteres', test: (value) => value.length >= 8 },
  { text: 'Una letra mayúscula', test: (value) => /[A-Z]/.test(value) },
  { text: 'Una letra minúscula', test: (value) => /[a-z]/.test(value) },
  { text: 'Un carácter especial (!@#$…)', test: (value) => /[!@#$%^&*(),.?":{}|<>]/.test(value) },
];

export const isStrongPassword = (value) => passwordRules.every((rule) => rule.test(value));
