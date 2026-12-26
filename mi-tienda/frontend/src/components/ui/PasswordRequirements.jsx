import { FiCheck, FiCircle } from 'react-icons/fi';
import { passwordRules } from '../../utils/password';

const PasswordRequirements = ({ password }) => (
  <ul className="mt-2 space-y-1 text-sm">
    {passwordRules.map(({ text, test }) => {
      const met = test(password);
      return (
        <li key={text} className={`flex items-center gap-2 ${met ? 'text-primary-600 dark:text-primary-300' : 'muted'}`}>
          {met ? <FiCheck size={14} aria-hidden /> : <FiCircle size={14} aria-hidden />}
          {text}
          <span className="sr-only">{met ? '(cumplido)' : '(pendiente)'}</span>
        </li>
      );
    })}
  </ul>
);

export default PasswordRequirements;
