import { isIos, useInstall } from './hooks'

/** Install button where the browser offers one, otherwise the steps for this device. */
export function InstallHelp() {
  const install = useInstall()
  if (install.installed) return <p>Installed. Open it from your home screen or app list.</p>
  if (install.canPrompt)
    return (
      <>
        <p>Install Daily Routine to open it like any other app, even offline.</p>
        <button className="btn" onClick={install.prompt}>
          Install
        </button>
      </>
    )
  if (isIos())
    return (
      <ol className="steps">
        <li>Open this page in <b>Safari</b>.</li>
        <li>Tap the <b>Share</b> button.</li>
        <li>Choose <b>Add to Home Screen</b>, then <b>Add</b>.</li>
      </ol>
    )
  return (
    <ul className="steps">
      <li><b>Android:</b> Chrome menu ⋮ → <b>Add to Home screen</b> or <b>Install app</b>.</li>
      <li><b>Windows, Mac, Linux:</b> in Chrome or Edge, click the install icon at the right end of the address bar.</li>
      <li><b>iPhone, iPad:</b> Safari → Share → <b>Add to Home Screen</b>.</li>
    </ul>
  )
}

/** Page behind the install link (#install). */
export function InstallPage({ onOpen }: { onOpen: () => void }) {
  return (
    <div className="signin">
      <div className="card signin-card">
        <img src={`${import.meta.env.BASE_URL}logo.svg`} alt="" width={72} height={72} />
        <h1>Install Daily Routine</h1>
        <InstallHelp />
        <button className="link" onClick={onOpen}>
          Use it in the browser instead
        </button>
      </div>
    </div>
  )
}
