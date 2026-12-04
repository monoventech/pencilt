import { GlobalRegistrator } from '@happy-dom/global-registrator'

GlobalRegistrator.register()

const dispatch = document.dispatchEvent.bind(document)
document.dispatchEvent = (event: Event): boolean => (event.type === 'selectionchange' ? true : dispatch(event))
