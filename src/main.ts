import { mount } from 'svelte'
import './app.css'
import App from './App.svelte'
import { applyTheme, cachedTheme } from './lib/theme'

// Apply the remembered theme before the first paint.
applyTheme(cachedTheme())

export default mount(App, { target: document.getElementById('app')! })
