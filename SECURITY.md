# Security & Privacy

## Clinical Data Protection

This application handles sensitive medical data. We take privacy seriously.

### What Data is Stored

**Clinical Data** (if you choose to use personal profile):
- Pachymetry measurements (corneal thickness)
- Keratometry readings (K-values)
- Refraction data (prescription)
- Visual acuity measurements
- Other ophthalmological exam results

### Where Data is Stored

**Option 1: .env File (Recommended)**
- File: `.env` in project root
- **NOT committed to git** (protected by `.gitignore`)
- Stays only on your local computer
- Never uploaded to any server

**Option 2: Browser localStorage**
- Stored locally in your browser
- Never sent to any server
- Cleared when you clear browser data
- Only accessible by this application

**Option 3: Hardcoded in personal-profile.js**
- Stored in source code on your computer
- **NOT committed to git** if you don't push it
- Your responsibility to keep private

### What is NOT Stored

✗ No cloud storage
✗ No server uploads
✗ No analytics tracking
✗ No third-party services
✗ No cookies for tracking

### Data Protection Measures

1. **`.gitignore`**: Prevents `.env` from being committed
2. **Example files only**: Repository contains only example data
3. **Local processing**: All calculations done in browser
4. **No network requests**: Application works offline
5. **User control**: You decide what data to enter

### Best Practices

**DO:**
✓ Use `.env` file for your real data
✓ Keep `.env` file private
✓ Use example values in shared code
✓ Clear localStorage on shared computers
✓ Review code before using

**DON'T:**
✗ Commit `.env` to git
✗ Share screenshots with your data
✗ Use on public/shared computers without clearing data
✗ Share your personal-profile.js with real data

### For Developers

If you're contributing to this project:

1. **Never commit real patient data**
2. Use example values in code (e.g., 450, 485)
3. Mark example data clearly with comments
4. Test with synthetic data only
5. Review `.gitignore` before commits

### Data Removal

To completely remove your clinical data:

```javascript
// In browser console:
localStorage.removeItem('visionaid_clinical_data');
```

Or delete the `.env` file from your computer.

### Compliance

This application:
- Does NOT store data on servers (no HIPAA/GDPR concerns)
- Does NOT transmit data over network
- Does NOT share data with third parties
- Is for personal use only
- Is NOT a medical device

### Questions?

If you have security concerns:
1. Review the source code (it's open)
2. Check `.gitignore` includes `.env`
3. Verify no network requests in browser DevTools
4. Use browser's private/incognito mode for extra privacy

---

**Remember**: This is an assistive tool for screen viewing only. Your clinical data is used solely to configure visual corrections on your local device.
