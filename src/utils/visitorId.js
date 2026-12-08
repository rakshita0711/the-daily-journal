export const getVisitorId = () => {
  let visitorId = localStorage.getItem("journal-visitor-id");

  if (!visitorId) {
    visitorId = crypto.randomUUID();

    localStorage.setItem("journal-visitor-id", visitorId);
  }

  return visitorId;
};