import { runEntrypoint } from '@companion-module/base'

import { CqExtendedInstance } from './instance.js'
import { UpgradeScripts } from './upgrades.js'

runEntrypoint(CqExtendedInstance, UpgradeScripts)
