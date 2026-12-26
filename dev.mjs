// Arranca backend y frontend a la vez: npm run dev
import { spawn } from 'node:child_process';

for (const app of ['backend', 'frontend']) {
  spawn('npm run dev', { cwd: `mi-tienda/${app}`, stdio: 'inherit', shell: true });
}
