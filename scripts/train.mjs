import env from '@next/env'
import {execFileSync} from 'node:child_process'
env.loadEnvConfig(process.cwd())
execFileSync(process.env.SIMA_PYTHON||'python3',['-I','engine/model_ai.py'],{stdio:'inherit'})
