import { format, formatDistanceToNow, isToday, isYesterday } from "date-fns";

export const formatMessageTime = (date) => {
  const messageDate = new Date(date);

  if (isToday(messageDate)) {
    return format(messageDate, "HH:mm");
  }

  if (isYesterday(messageDate)) {
    return "Yesterday";
  }

  return format(messageDate, "MMM d");
};

export const formatLastSeen = (date) => {
  if (!date) return "Never";
  return formatDistanceToNow(new Date(date), { addSuffix: true });
};

export const formatFullDateTime = (date) => {
  return format(new Date(date), "MMM d, yyyy HH:mm");
};
