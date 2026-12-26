{
  const read = (key) => {
    try {
      return localStorage.getItem(key)
    } catch {
      return null
    }
  }
  const { dataset } = document.documentElement
  const theme = read('maryam-theme')
  if (theme === 'light' || theme === 'dark') dataset.theme = theme
  if (read('maryam-large-text') === 'yes') dataset.text = 'large'
}
