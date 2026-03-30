const sanitizeUser = (user) => {
  if (!user) return null;
  
  const userObject = user.toObject ? user.toObject() : user;
  
  // Remove sensitive fields
  const { password, resetPasswordToken, resetPasswordExpire, __v, ...sanitizedUser } = userObject;
  
  return sanitizedUser;
};

const sanitizeListing = (listing) => {
  if (!listing) return null;
  
  const listingObject = listing.toObject ? listing.toObject() : listing;
  
  // Remove internal fields
  const { __v, ...sanitizedListing } = listingObject;
  
  return sanitizedListing;
};

module.exports = { sanitizeUser, sanitizeListing };
