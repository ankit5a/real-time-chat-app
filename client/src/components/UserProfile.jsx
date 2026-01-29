import { useState, useRef } from "react";
import {
  X,
  Camera,
  Mail,
  User as UserIcon,
  Calendar,
  Edit2,
  Save,
  MessageCircle,
} from "lucide-react";
import { formatFullDateTime } from "../utils/dateUtils";
import axios from "../config/axios";
import { toast } from "react-toastify";

const UserProfile = ({ user, currentUser, onClose, onUpdateProfile }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editedStatus, setEditedStatus] = useState(user?.statusMessage || "");
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);

  const isOwnProfile = user?._id === (currentUser?._id || currentUser?.id);

  const handleAvatarChange = async (e) => {
    const file = e.target.files[0];
    if (!file || !file.type.startsWith("image/")) {
      toast.error("Please select an image file");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.warning("Image size must be less than 5MB");
      return;
    }

    setUploading(true);
    try {
      // Upload to Cloudinary via our API
      const formData = new FormData();
      formData.append("avatar", file);

      const uploadResponse = await axios.post("/api/upload/avatar", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      // Update user profile with new avatar URL
      const response = await axios.patch("/api/auth/profile", {
        avatar: uploadResponse.data.url,
      });

      if (onUpdateProfile) {
        onUpdateProfile(response.data);
      }

      toast.success("Profile picture updated successfully!");
    } catch (error) {
      console.error("Error updating avatar:", error);
      toast.error("Failed to update profile picture. Please try again.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleSaveStatus = async () => {
    try {
      const response = await axios.patch("/api/auth/profile", {
        statusMessage: editedStatus,
      });

      if (onUpdateProfile) {
        onUpdateProfile(response.data);
      }

      setIsEditing(false);
      toast.success("Status updated successfully!");
    } catch (error) {
      console.error("Error updating status:", error);
      toast.error("Failed to update status");
    }
  };

  if (!user) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="relative bg-gradient-to-r from-primary-500 to-primary-600 p-6 rounded-t-2xl">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 bg-white/10 hover:bg-white/20 rounded-full transition"
          >
            <X className="w-5 h-5 text-white" />
          </button>

          {/* Avatar */}
          <div className="flex flex-col items-center">
            <div className="relative">
              <img
                src={user.avatar}
                alt={user.username}
                className="w-32 h-32 rounded-full border-4 border-white shadow-lg object-cover"
              />
              {isOwnProfile && (
                <>
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleAvatarChange}
                    accept="image/*"
                    className="hidden"
                  />
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    className="absolute bottom-0 right-0 p-3 bg-white text-primary-500 rounded-full shadow-lg hover:bg-gray-50 transition disabled:opacity-50"
                    title="Change profile picture"
                  >
                    {uploading ? (
                      <div className="w-5 h-5 border-2 border-primary-500 border-t-transparent rounded-full animate-spin"></div>
                    ) : (
                      <Camera className="w-5 h-5" />
                    )}
                  </button>
                </>
              )}
              {/* Online status indicator */}
              {!isOwnProfile && user.status === "online" && (
                <div className="absolute bottom-2 right-2 w-6 h-6 bg-green-500 rounded-full border-4 border-white"></div>
              )}
            </div>

            <h2 className="text-2xl font-bold text-white mt-4">
              {user.username}
            </h2>
            <p className="text-white/80 text-sm">
              {user.status === "online" ? "Online" : "Offline"}
            </p>
          </div>
        </div>

        {/* Profile Details */}
        <div className="p-6 space-y-6">
          {/* Email */}
          <div className="flex items-start space-x-3">
            <div className="p-2 bg-primary-50 rounded-lg">
              <Mail className="w-5 h-5 text-primary-500" />
            </div>
            <div className="flex-1">
              <p className="text-sm text-gray-500">Email</p>
              <p className="font-medium text-gray-800">{user.email}</p>
            </div>
          </div>

          {/* Username */}
          <div className="flex items-start space-x-3">
            <div className="p-2 bg-primary-50 rounded-lg">
              <UserIcon className="w-5 h-5 text-primary-500" />
            </div>
            <div className="flex-1">
              <p className="text-sm text-gray-500">Username</p>
              <p className="font-medium text-gray-800">@{user.username}</p>
            </div>
          </div>

          {/* Member Since */}
          {user.createdAt && (
            <div className="flex items-start space-x-3">
              <div className="p-2 bg-primary-50 rounded-lg">
                <Calendar className="w-5 h-5 text-primary-500" />
              </div>
              <div className="flex-1">
                <p className="text-sm text-gray-500">Member Since</p>
                <p className="font-medium text-gray-800">
                  {formatFullDateTime(user.createdAt)}
                </p>
              </div>
            </div>
          )}

          {/* Status Message */}
          <div className="border-t pt-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-gray-800">About</h3>
              {isOwnProfile && !isEditing && (
                <button
                  onClick={() => setIsEditing(true)}
                  className="p-2 hover:bg-gray-100 rounded-lg transition"
                  title="Edit status"
                >
                  <Edit2 className="w-4 h-4 text-gray-600" />
                </button>
              )}
            </div>

            {isEditing && isOwnProfile ? (
              <div className="space-y-3">
                <textarea
                  value={editedStatus}
                  onChange={(e) => setEditedStatus(e.target.value)}
                  placeholder="Write something about yourself..."
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none resize-none"
                  rows={3}
                  maxLength={150}
                />
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-500">
                    {editedStatus.length}/150
                  </span>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => {
                        setEditedStatus(user.statusMessage || "");
                        setIsEditing(false);
                      }}
                      className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleSaveStatus}
                      className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition flex items-center space-x-2"
                    >
                      <Save className="w-4 h-4" />
                      <span>Save</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-gray-600 italic">
                {user.statusMessage || "No status message yet"}
              </p>
            )}
          </div>

          {/* Additional Info for Other Users */}
          {!isOwnProfile && (
            <div className="border-t pt-6 space-y-3">
              <button
                onClick={onClose}
                className="w-full py-3 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition font-medium flex items-center justify-center space-x-2"
              >
                <MessageCircle className="w-5 h-5" />
                <span>Send Message</span>
              </button>
              <button className="w-full py-3 border-2 border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition font-medium">
                Block User
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default UserProfile;
