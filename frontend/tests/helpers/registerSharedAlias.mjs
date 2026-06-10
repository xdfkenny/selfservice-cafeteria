import { register } from 'node:module'

register(new URL('./sharedAliasLoader.mjs', import.meta.url))
