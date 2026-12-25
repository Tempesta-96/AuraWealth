"""Process-local query-topic drift detection against the synthetic training baseline."""
from collections import Counter, deque
from threading import Lock
from services.retrieval import TOPICS, concepts


class DriftMonitor:
    def __init__(self, window=120, minimum=24, threshold=.35):
        self._window = deque(maxlen=window)
        self._lock = Lock()
        self.minimum, self.threshold = minimum, threshold
        self.baseline = {topic: 1/len(TOPICS) for topic in TOPICS}
        self.baseline['unknown'] = 0.

    def observe(self, query):
        # Store only a categorical label, not the potentially private query text.
        labels = sorted(concepts(query))
        with self._lock: self._window.append(labels[0] if labels else 'unknown')
        return self.report()

    def report(self):
        with self._lock: counts = Counter(self._window)
        total = sum(counts.values())
        if total < self.minimum:
            return {'status':'warming_up','sample_size':total,'minimum':self.minimum}
        observed = {topic:counts[topic]/total for topic in self.baseline}
        distance = .5*sum(abs(observed[topic]-weight) for topic,weight in self.baseline.items())
        alert = distance >= self.threshold
        return {'status':'review_required' if alert else 'stable','sample_size':total,
                'total_variation_distance':round(distance,4),'threshold':self.threshold,
                'observed_distribution':observed,'baseline':'uniform synthetic corpus topics',
                'action':'Review coverage and validate new queries before changing retrieval models.' if alert else 'Continue monitoring.'}


monitor = DriftMonitor()
