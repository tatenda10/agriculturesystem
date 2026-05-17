import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { auth } from '../api/client'

export default function Profile() {
  const { user, updateUser } = useAuth()
  const [form, setForm] = useState({
    display_name: '',
    location: '',
    province: '',
    district: '',
  })
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!user?.profile) return
    setForm({
      display_name: user.profile.display_name || '',
      location: user.profile.location || '',
      province: user.profile.province || '',
      district: user.profile.district || '',
    })
  }, [user])

  function updateField(key, value) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitting(true)
    setMessage('')

    try {
      const updatedProfile = await auth.updateProfile(form)
      updateUser({ profile: { ...user?.profile, ...updatedProfile } })
      setMessage('Profile updated.')
    } catch (err) {
      setMessage(err.message || 'Update failed.')
    } finally {
      setSubmitting(false)
    }
  }

  if (!user) return null

  return (
    <>
      <h1 className="page-title">Profile</h1>
      <p className="page-subtitle">
        {user.email || user.phone} | {user.role}
      </p>
      <div className="card">
        {message && (
          <div className={message === 'Profile updated.' ? 'alert alert-success' : 'alert alert-error'}>
            {message}
          </div>
        )}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="display_name">Display name</label>
            <input id="display_name" value={form.display_name} onChange={(event) => updateField('display_name', event.target.value)} />
          </div>
          <div className="form-group">
            <label htmlFor="location">Location</label>
            <input id="location" value={form.location} onChange={(event) => updateField('location', event.target.value)} />
          </div>
          <div className="form-group">
            <label htmlFor="province">Province</label>
            <input id="province" value={form.province} onChange={(event) => updateField('province', event.target.value)} />
          </div>
          <div className="form-group">
            <label htmlFor="district">District</label>
            <input id="district" value={form.district} onChange={(event) => updateField('district', event.target.value)} />
          </div>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Saving...' : 'Save profile'}
          </button>
        </form>
      </div>
    </>
  )
}
