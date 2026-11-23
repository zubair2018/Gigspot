import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getSkill, updateSkill } from '../firebase/db'
import { formFromListing, listingPayload } from '../shared/listingform'
import { validateListing } from '../shared/validation'
import { EditLayout, LoadingScreen } from './EditJob'

export default function EditSkill() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState(null)

  useEffect(() => {
    async function loadSkill() {
      if (!user) return

      try {
        const skill = await getSkill(id)

        if (!skill || skill.postedBy?.uid !== user.uid) {
          navigate('/')
          return
        }

        setForm(formFromListing(skill, 'skill'))
      } catch (error) {
        console.error('Service edit load error:', error)
        setError('Unable to load service details.')
      } finally {
        setLoading(false)
      }
    }

    loadSkill()
  }, [id, user, navigate])

  function set(field, value) {
    setForm(previous => {
      const next = { ...previous, [field]: value }
      if (field === 'category') next.subcategory = ''
      if (field === 'district') next.town = ''
      return next
    })
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    const validationError = validateListing(form, 'skill')
    if (validationError) {
      setError(validationError)
      return
    }

    setSaving(true)

    try {
      await updateSkill(id, listingPayload(form, 'skill'))
      navigate(`/job/${id}`)
    } catch (error) {
      console.error('Service update error:', error)
      setError('Unable to update service. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  if (loading || !form) return <LoadingScreen />

  return (
    <EditLayout
      title="Edit Service"
      subtitle="Update your service details."
      form={form}
      set={set}
      type="skill"
      error={error}
      saving={saving}
      onSubmit={handleSubmit}
      onCancel={() => navigate(-1)}
    />
  )
}