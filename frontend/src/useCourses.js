import { useEffect, useState } from 'react';
import { API } from './api';

export default function useCourses() {
  const [courses, setCourses] = useState([]);
  useEffect(() => {
    fetch(`${API}/api/courses`)
      .then((r) => r.json())
      .then(setCourses)
      .catch(() => {});
  }, []);
  return courses;
}