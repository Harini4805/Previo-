import re
import sys

def update_app():
    with open('src/App.tsx', 'r', encoding='utf-8') as f:
        content = f.read()

    # 1. Update Profile & Record handle saves
    old_save_profile = r'const handleSaveProfile = \(updatedProfile: Partial<UserProfile>\) => \{\s*setProfile\(prev => \(\{ \.\.\.prev, \.\.\.updatedProfile \}\)\);\s*setIsProfileModalOpen\(false\);\s*\};'
    
    new_save_profile = """const handleSaveProfile = async (updatedProfile: Partial<UserProfile>) => {
    try {
      const resp = await fetch('http://localhost:5000/api/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedProfile)
      });
      const data = await resp.json();
      setProfile(data);
      setIsProfileModalOpen(false);
    } catch (e) {
      console.error('Failed to save profile to MongoDB:', e);
    }
  };"""

    content = re.sub(old_save_profile, new_save_profile, content, flags=re.DOTALL)

    old_save_record = r'const handleSaveRecord = \(record: Omit<HealthRecord, \'id\'>\) => \{\s*setRecords\(prev => \[\.\.\.prev, \{ \.\.\.record, id: Math\.random\(\)\.toString\(36\)\.substr\(2, 9\) \}\]\);\s*setIsRecordModalOpen\(false\);\s*\};'
    
    new_save_record = """const handleSaveRecord = async (record: Omit<HealthRecord, 'id'>) => {
    try {
      const resp = await fetch('http://localhost:5000/api/records', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...record, id: Math.random().toString(36).substr(2, 9) })
      });
      const data = await resp.json();
      setRecords(prev => [...prev, data]);
      setIsRecordModalOpen(false);
    } catch (e) {
      console.error('Failed to save record to MongoDB:', e);
    }
  };"""

    content = re.sub(old_save_record, new_save_record, content, flags=re.DOTALL)

    # 2. Add useEffect to fetch initial DB values
    # We will slide it right before handleSaveProfile
    fetch_effect = """
  // MongoDB Initial Fetch
  React.useEffect(() => {
    fetch('http://localhost:5000/api/profile')
      .then(res => res.json())
      .then(data => { if (data) setProfile(data); })
      .catch(err => console.error('MongoDB Profile Fetch Error:', err));

    fetch('http://localhost:5000/api/records')
      .then(res => res.json())
      .then(data => { if (Array.isArray(data) && data.length) setRecords(data); })
      .catch(err => console.error('MongoDB Records Fetch Error:', err));
  }, []);

  const handleSaveProfile"""
    
    content = content.replace("const handleSaveProfile", fetch_effect, 1)

    with open('src/App.tsx', 'w', encoding='utf-8') as f:
        f.write(content)

if __name__ == '__main__':
    update_app()
