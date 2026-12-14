/* eslint-disable @typescript-eslint/no-unused-vars */
'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useUser } from '@/contexts/UserContext'
import { supabase } from '@/lib/supabase/client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  User,
  Mail,
  Phone,
  MapPin,
  Calendar,
  GraduationCap,
  IdCard,
  School,
  Save,
  Loader2,
  Edit2,
  Camera,
  UserCheck,
  Award,
  X,
  Sparkles,
} from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

interface PupilProfile {
  id: string
  vin_id: string
  full_name: string
  display_name: string
  email: string
  class?: string
  class_arm?: string
  phone?: string
  address?: string
  guardian_name?: string
  guardian_phone?: string
  guardian_email?: string
  date_of_birth?: string
  gender?: string
  photo_url?: string
  admission_number?: string
  admission_year?: number
  created_at: string
}

export default function PupilProfilePage() {
  const router = useRouter()
  const { user, loading: userLoading } = useUser()
  const [profile, setProfile] = useState<PupilProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [formData, setFormData] = useState<Partial<PupilProfile>>({})
  const fileInputRef = useRef<HTMLInputElement>(null)

  // ─── Fetch profile ──────────────────────────────────────────────────────────
  useEffect(() => {
    if (!user?.id) return

    const fetchProfile = async () => {
      try {
        setLoading(true)
        
        const { data: profileData, error: profileError } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .maybeSingle()

        if (profileError) {
          console.error('Error fetching profile:', profileError)
          toast.error('Failed to load profile')
          return
        }

        if (profileData) {
          setProfile(profileData as PupilProfile)
          setFormData(profileData as PupilProfile)
        }
      } catch (error) {
        console.error('Error:', error)
        toast.error('Failed to load profile')
      } finally {
        setLoading(false)
      }
    }

    fetchProfile()
  }, [user?.id])

  // ─── Handle photo upload ────────────────────────────────────────────────────
  const handlePhotoUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file || !profile?.id) {
      toast.error('No file selected')
      return
    }

    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file (JPEG, PNG, WebP)')
      return
    }

    if (file.size > 2 * 1024 * 1024) {
      toast.error('Image must be less than 2MB')
      return
    }

    setIsUploading(true)

    try {
      const fileExt = file.name.split('.').pop()
      const fileName = `${profile.id}-${Date.now()}.${fileExt}`
      const filePath = `${profile.id}/${fileName}`

      const { error: uploadError } = await supabase.storage
        .from('profiles')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: true,
        })

      if (uploadError) {
        console.error('Upload error:', uploadError)
        toast.error('Failed to upload image: ' + uploadError.message)
        setIsUploading(false)
        return
      }

      const { data: { publicUrl } } = supabase.storage
        .from('profiles')
        .getPublicUrl(filePath)

      const { error: updateError } = await supabase
        .from('profiles')
        .update({
          photo_url: publicUrl,
          updated_at: new Date().toISOString(),
        })
        .eq('id', profile.id)

      if (updateError) {
        console.error('Update error:', updateError)
        toast.error('Failed to update profile photo')
        setIsUploading(false)
        return
      }

      setProfile((prev) => (prev ? { ...prev, photo_url: publicUrl } : null))
      setFormData((prev) => ({ ...prev, photo_url: publicUrl }))

      toast.success('Profile photo updated successfully!')
    } catch (error) {
      console.error('Error:', error)
      toast.error('Failed to upload image')
    } finally {
      setIsUploading(false)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  // ─── Handle remove photo ────────────────────────────────────────────────────
  const handleRemovePhoto = async () => {
    if (!profile?.id) return

    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          photo_url: null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', profile.id)

      if (error) {
        console.error('Error removing photo:', error)
        toast.error('Failed to remove photo')
        return
      }

      setProfile((prev) => (prev ? { ...prev, photo_url: undefined } : null))
      setFormData((prev) => ({ ...prev, photo_url: undefined }))
      toast.success('Profile photo removed')
    } catch (error) {
      console.error('Error:', error)
      toast.error('Failed to remove photo')
    }
  }

  // ─── Handle save ────────────────────────────────────────────────────────────
  const handleSave = async () => {
    if (!profile?.id) return

    setSaving(true)
    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: formData.full_name,
          display_name: formData.display_name,
          phone: formData.phone,
          address: formData.address,
          guardian_name: formData.guardian_name,
          guardian_phone: formData.guardian_phone,
          guardian_email: formData.guardian_email,
          date_of_birth: formData.date_of_birth,
          gender: formData.gender,
          updated_at: new Date().toISOString(),
        })
        .eq('id', profile.id)

      if (error) {
        console.error('Error updating profile:', error)
        toast.error('Failed to save changes')
        return
      }

      setProfile((prev) => ({ ...prev, ...formData } as PupilProfile))
      setIsEditing(false)
      toast.success('Profile updated successfully!')
    } catch (error) {
      console.error('Error:', error)
      toast.error('Failed to save changes')
    } finally {
      setSaving(false)
    }
  }

  const getInitials = (name: string) => {
    if (!name) return 'P'
    const parts = name.trim().split(/\s+/)
    if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
    return parts[0][0]?.toUpperCase() || 'P'
  }

  if (loading || userLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] px-4">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
          <p className="text-sm font-medium text-slate-500">Loading your profile...</p>
        </div>
      </div>
    )
  }

  if (!user || (user.role !== 'student' && user.role !== 'pupil')) {
    router.replace('/portal')
    return null
  }

  const displayName = profile?.display_name || profile?.full_name || 'Pupil'
  const initials = getInitials(displayName)
  const fullName = profile?.full_name || displayName
  const photoUrl = profile?.photo_url

  return (
    <div className="min-h-screen bg-slate-50/70 w-full max-w-full overflow-x-hidden pb-28 sm:pb-16">
      <div className="max-w-5xl mx-auto px-3.5 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-4 sm:space-y-6">
        
        {/* ─── Header & Action Buttons ────────────────────────────────────────── */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 bg-white sm:bg-transparent p-4 sm:p-0 rounded-2xl sm:rounded-none border sm:border-0 border-slate-200/80 shadow-sm sm:shadow-none">
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold font-display text-[#0A2472] tracking-tight">
              My Profile
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              View and manage your student records
            </p>
          </div>

          <div className="flex items-center gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
            {isEditing ? (
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setIsEditing(false)
                    setFormData(profile || {})
                  }}
                  disabled={saving}
                  className="flex-1 sm:flex-none h-9 text-xs sm:text-sm border-slate-300 hover:bg-slate-100"
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={handleSave}
                  disabled={saving}
                  className="flex-1 sm:flex-none h-9 text-xs sm:text-sm bg-emerald-600 hover:bg-emerald-700 text-white font-medium shadow-sm"
                >
                  {saving ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="w-3.5 h-3.5 mr-1.5" />
                      Save Changes
                    </>
                  )}
                </Button>
              </div>
            ) : (
              <Button
                type="button"
                size="sm"
                onClick={() => setIsEditing(true)}
                className="w-full sm:w-auto h-9 text-xs sm:text-sm bg-[#0A2472] hover:bg-[#1A3A8A] text-white font-medium shadow-sm"
              >
                <Edit2 className="w-3.5 h-3.5 mr-1.5" />
                Edit Profile
              </Button>
            )}
          </div>
        </div>

        {/* ─── Profile Hero Banner & Avatar Card ─────────────────────────────── */}
        <Card className="border-0 shadow-sm sm:shadow-md overflow-hidden bg-white rounded-2xl">
          {/* Banner Graphic */}
          <div className="relative h-24 sm:h-32 bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-800">
            <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:16px_16px]" />
          </div>

          <CardContent className="px-4 sm:px-6 pb-6 pt-0">
            {/* Avatar & Identifiers Layout (In-Flow to avoid Mobile Overlap) */}
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 -mt-12 sm:-mt-14 mb-4">
              <div className="flex flex-col sm:flex-row items-center sm:items-end gap-3.5 text-center sm:text-left">
                {/* Avatar with Camera Button */}
                <div className="relative shrink-0">
                  <Avatar className="w-24 h-24 sm:w-28 sm:h-28 border-4 border-white shadow-lg bg-emerald-600">
                    <AvatarImage src={photoUrl || undefined} alt={fullName} className="object-cover" />
                    <AvatarFallback className="text-2xl sm:text-3xl font-bold text-white bg-emerald-600">
                      {initials}
                    </AvatarFallback>
                  </Avatar>

                  {/* Photo Actions Button Cluster */}
                  <div className="absolute bottom-0 right-0 flex items-center gap-1 bg-white p-0.5 rounded-full shadow-md border border-slate-100">
                    {photoUrl && (
                      <button
                        type="button"
                        onClick={handleRemovePhoto}
                        className="p-1.5 bg-rose-50 text-rose-600 rounded-full hover:bg-rose-100 transition-colors"
                        title="Remove photo"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isUploading}
                      className="p-1.5 bg-slate-900 text-white rounded-full hover:bg-slate-800 transition-colors disabled:opacity-50"
                      title="Upload photo"
                    >
                      {isUploading ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Camera className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                  </div>
                </div>

                {/* Primary Student Name & Basic Badges */}
                <div className="min-w-0 space-y-1">
                  <h2 className="text-lg sm:text-2xl font-bold text-slate-900 font-display truncate">
                    {fullName}
                  </h2>
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5">
                    <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-[11px] font-medium px-2 py-0.5">
                      {profile?.class || 'No Class Assigned'}
                    </Badge>
                    {profile?.vin_id && (
                      <Badge variant="outline" className="text-[11px] font-mono border-slate-200 text-slate-700 px-2 py-0.5">
                        {profile.vin_id}
                      </Badge>
                    )}
                  </div>
                </div>
              </div>

              {/* Status Badges */}
              <div className="flex items-center justify-center sm:justify-end gap-2 pt-2 sm:pt-0">
                <Badge className="bg-emerald-100/80 text-emerald-800 border-0 text-xs px-2.5 py-1">
                  <UserCheck className="w-3.5 h-3.5 mr-1" />
                  Active Student
                </Badge>
                <Badge variant="outline" className="text-xs text-slate-600 border-slate-200 px-2.5 py-1">
                  Joined {profile?.admission_year || new Date().getFullYear()}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* ─── Quick Stats Grid ──────────────────────────────────────────────── */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-4">
          <Card className="border border-slate-200/80 shadow-none bg-white rounded-xl">
            <CardContent className="p-3.5 sm:p-4 flex items-center gap-3">
              <div className="p-2 sm:p-2.5 rounded-lg bg-emerald-50 text-emerald-600 shrink-0">
                <GraduationCap className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-slate-500 font-medium truncate">Current Class</p>
                <p className="text-sm sm:text-base font-bold text-slate-900 truncate">
                  {profile?.class || 'N/A'}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="border border-slate-200/80 shadow-none bg-white rounded-xl">
            <CardContent className="p-3.5 sm:p-4 flex items-center gap-3">
              <div className="p-2 sm:p-2.5 rounded-lg bg-indigo-50 text-indigo-600 shrink-0">
                <IdCard className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-slate-500 font-medium truncate">VIN ID</p>
                <p className="text-sm sm:text-base font-bold font-mono text-slate-900 truncate">
                  {profile?.vin_id || 'N/A'}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="col-span-2 sm:col-span-1 border border-slate-200/80 shadow-none bg-white rounded-xl">
            <CardContent className="p-3.5 sm:p-4 flex items-center gap-3">
              <div className="p-2 sm:p-2.5 rounded-lg bg-amber-50 text-amber-600 shrink-0">
                <Award className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-slate-500 font-medium truncate">Admission Year</p>
                <p className="text-sm sm:text-base font-bold text-slate-900 truncate">
                  {profile?.admission_year || 'N/A'}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* ─── Personal Information ──────────────────────────────────────────── */}
        <Card className="border border-slate-200/80 shadow-none sm:shadow-sm bg-white rounded-2xl">
          <CardHeader className="p-4 sm:p-6 pb-2 sm:pb-3 border-b border-slate-100">
            <CardTitle className="text-base sm:text-lg font-bold font-display text-[#0A2472] flex items-center gap-2">
              <User className="w-4 h-4 text-emerald-600 shrink-0" />
              Personal Information
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 sm:p-6 grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
            <div className="min-w-0">
              <Label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Full Name</Label>
              {isEditing ? (
                <Input
                  value={formData.full_name || ''}
                  onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                  className="mt-1 h-10 text-base sm:text-sm"
                  placeholder="Enter full name"
                />
              ) : (
                <p className="text-sm font-medium text-slate-900 mt-1 truncate">{profile?.full_name || '-'}</p>
              )}
            </div>

            <div className="min-w-0">
              <Label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Display Name</Label>
              {isEditing ? (
                <Input
                  value={formData.display_name || ''}
                  onChange={(e) => setFormData({ ...formData, display_name: e.target.value })}
                  className="mt-1 h-10 text-base sm:text-sm"
                  placeholder="Enter display name"
                />
              ) : (
                <p className="text-sm font-medium text-slate-900 mt-1 truncate">{profile?.display_name || '-'}</p>
              )}
            </div>

            <div className="min-w-0">
              <Label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Email Address</Label>
              <div className="flex items-center gap-2 mt-1">
                <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                <p className="text-sm font-medium text-slate-900 break-all">{profile?.email || '-'}</p>
              </div>
            </div>

            <div className="min-w-0">
              <Label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Phone</Label>
              {isEditing ? (
                <Input
                  value={formData.phone || ''}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="mt-1 h-10 text-base sm:text-sm"
                  placeholder="e.g. +234..."
                />
              ) : (
                <div className="flex items-center gap-2 mt-1">
                  <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                  <p className="text-sm font-medium text-slate-900">{profile?.phone || 'Not provided'}</p>
                </div>
              )}
            </div>

            <div className="min-w-0">
              <Label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Date of Birth</Label>
              {isEditing ? (
                <Input
                  type="date"
                  value={formData.date_of_birth || ''}
                  onChange={(e) => setFormData({ ...formData, date_of_birth: e.target.value })}
                  className="mt-1 h-10 text-base sm:text-sm"
                />
              ) : (
                <div className="flex items-center gap-2 mt-1">
                  <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
                  <p className="text-sm font-medium text-slate-900">
                    {profile?.date_of_birth ? new Date(profile.date_of_birth).toLocaleDateString() : 'Not provided'}
                  </p>
                </div>
              )}
            </div>

            <div className="min-w-0">
              <Label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Gender</Label>
              {isEditing ? (
                <select
                  value={formData.gender || ''}
                  onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                  className="w-full mt-1 h-10 px-3 rounded-md border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 text-base sm:text-sm"
                >
                  <option value="">Select gender</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                </select>
              ) : (
                <p className="text-sm font-medium text-slate-900 mt-1 capitalize">{profile?.gender || 'Not provided'}</p>
              )}
            </div>

            <div className="min-w-0 sm:col-span-2">
              <Label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Residential Address</Label>
              {isEditing ? (
                <Input
                  value={formData.address || ''}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="mt-1 h-10 text-base sm:text-sm"
                  placeholder="Enter residential address"
                />
              ) : (
                <div className="flex items-start gap-2 mt-1">
                  <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                  <p className="text-sm font-medium text-slate-900 break-words">{profile?.address || 'Not provided'}</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* ─── School Information ────────────────────────────────────────────── */}
        <Card className="border border-slate-200/80 shadow-none sm:shadow-sm bg-white rounded-2xl">
          <CardHeader className="p-4 sm:p-6 pb-2 sm:pb-3 border-b border-slate-100">
            <CardTitle className="text-base sm:text-lg font-bold font-display text-[#0A2472] flex items-center gap-2">
              <School className="w-4 h-4 text-emerald-600 shrink-0" />
              Official School Details
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 sm:p-6 grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
            <div className="min-w-0">
              <Label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">VIN ID</Label>
              <div className="flex items-center gap-2 mt-1">
                <IdCard className="w-4 h-4 text-slate-400 shrink-0" />
                <p className="text-sm font-mono font-medium text-slate-900">{profile?.vin_id || '-'}</p>
              </div>
            </div>

            <div className="min-w-0">
              <Label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Admission Number</Label>
              <div className="flex items-center gap-2 mt-1">
                <School className="w-4 h-4 text-slate-400 shrink-0" />
                <p className="text-sm font-medium text-slate-900">{profile?.admission_number || 'Not assigned'}</p>
              </div>
            </div>

            <div className="min-w-0">
              <Label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Registered Class</Label>
              <div className="flex items-center gap-2 mt-1">
                <GraduationCap className="w-4 h-4 text-slate-400 shrink-0" />
                <p className="text-sm font-medium text-slate-900">{profile?.class || 'Not assigned'}</p>
              </div>
            </div>

            <div className="min-w-0">
              <Label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Admission Year</Label>
              <div className="flex items-center gap-2 mt-1">
                <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
                <p className="text-sm font-medium text-slate-900">{profile?.admission_year || 'Not assigned'}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* ─── Guardian Information ──────────────────────────────────────────── */}
        <Card className="border border-slate-200/80 shadow-none sm:shadow-sm bg-white rounded-2xl">
          <CardHeader className="p-4 sm:p-6 pb-2 sm:pb-3 border-b border-slate-100">
            <CardTitle className="text-base sm:text-lg font-bold font-display text-[#0A2472] flex items-center gap-2">
              <User className="w-4 h-4 text-emerald-600 shrink-0" />
              Guardian & Emergency Contact
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 sm:p-6 grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
            <div className="min-w-0">
              <Label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Guardian Name</Label>
              {isEditing ? (
                <Input
                  value={formData.guardian_name || ''}
                  onChange={(e) => setFormData({ ...formData, guardian_name: e.target.value })}
                  className="mt-1 h-10 text-base sm:text-sm"
                  placeholder="Enter guardian name"
                />
              ) : (
                <p className="text-sm font-medium text-slate-900 mt-1 truncate">{profile?.guardian_name || 'Not provided'}</p>
              )}
            </div>

            <div className="min-w-0">
              <Label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Guardian Phone</Label>
              {isEditing ? (
                <Input
                  value={formData.guardian_phone || ''}
                  onChange={(e) => setFormData({ ...formData, guardian_phone: e.target.value })}
                  className="mt-1 h-10 text-base sm:text-sm"
                  placeholder="e.g. +234..."
                />
              ) : (
                <div className="flex items-center gap-2 mt-1">
                  <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                  <p className="text-sm font-medium text-slate-900">{profile?.guardian_phone || 'Not provided'}</p>
                </div>
              )}
            </div>

            <div className="min-w-0 sm:col-span-2">
              <Label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Guardian Email</Label>
              {isEditing ? (
                <Input
                  type="email"
                  value={formData.guardian_email || ''}
                  onChange={(e) => setFormData({ ...formData, guardian_email: e.target.value })}
                  className="mt-1 h-10 text-base sm:text-sm"
                  placeholder="Enter guardian email"
                />
              ) : (
                <div className="flex items-center gap-2 mt-1">
                  <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                  <p className="text-sm font-medium text-slate-900 break-all">{profile?.guardian_email || 'Not provided'}</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* ─── Footer ────────────────────────────────────────────────────────── */}
        <div className="text-center text-xs text-slate-400 pt-4 border-t border-slate-200/60">
          <p className="font-medium text-slate-500">Vincollins Schools • Student Profile</p>
          <p className="mt-1">&copy; {new Date().getFullYear()} Vincollins Schools. All rights reserved.</p>
        </div>

      </div>
    </div>
  )
}