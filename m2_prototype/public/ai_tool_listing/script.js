// CREATE/EDIT LISTING PAGE
// ===============================
const listingForm = document.getElementById('listingForm');
if (listingForm) {
  listingForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const name = document.getElementById('name').value;
    const category = document.getElementById('category').value;
    const description = document.getElementById('description').value;
    const website = document.getElementById('website').value;

    const payload = { name, category, description, website };

    try {
      const res = await fetch('/listings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (res.ok) {
        alert(data.message || 'Listing saved successfully!');
        window.location.href = '/index.html';
      } else {
        alert(data.message || 'Error saving listing.');
      }
    } catch (err) {
      console.error('Error:', err);
      alert('Failed to save listing.');
    }
  });
}


// REVIEWS SECTION
// ===============================
const reviewForm = document.getElementById('reviewForm');
if (reviewForm) {
  reviewForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const reviewText = document.getElementById('reviewText').value;
    const rating = document.getElementById('rating').value;

    try {
      const res = await fetch('/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reviewText, rating })
      });
      const data = await res.json();
      if (res.ok) {
        alert(data.message || 'Review submitted!');
        window.location.reload();
      } else {
        alert(data.message || 'Error submitting review.');
      }
    } catch (err) {
      console.error('Error:', err);
      alert('Could not submit review.');
    }
  });
}

