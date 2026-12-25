import csv
import json
import tempfile
import unittest
from pathlib import Path
from services.structured_vision_service import extract_table, extract_chart, generate_synthetic


class StructuredTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.path = Path(self.temp.name) / 'chart.csv'
        with self.path.open('w', newline='', encoding='utf-8') as f:
            writer = csv.writer(f)
            writer.writerow(['month', 'stocks', 'bonds', 'cash'])
            writer.writerows([[f'M{i}', i * 10, i * 20, 50] for i in range(10)])

    def test_exact_40_cells_and_chart(self):
        result = extract_table(str(self.path))
        self.assertEqual(result['cell_count'], 40)
        self.assertEqual(result['records'][3], {'month': 'M3', 'stocks': 30, 'bonds': 60, 'cash': 50})
        self.assertEqual(result['chart']['data_point_count'], 30)
        self.assertTrue(result['chart']['meets_30_points_3_series_requirement'])

    def test_tenfold_generation_preserves_ranges_and_relationship(self):
        result = generate_synthetic(str(self.path))
        self.assertEqual(result['generated_rows'], 100)
        self.assertTrue(all(0 <= row['stocks'] <= 90 and row['cash'] == 50 for row in result['records']))
        self.assertTrue(all(abs(row['bonds'] - 2*row['stocks']) < .001 for row in result['records']))
        self.assertGreater(len({row['stocks'] for row in result['records']}), 10)

    def test_insufficient_chart_does_not_invent_data(self):
        self.path.write_text('label,value\na,1\nb,2\n', encoding='utf-8')
        result = extract_chart(str(self.path))
        self.assertFalse(result['meets_30_points_3_series_requirement'])
        self.assertEqual(result['data_point_count'], 2)

    def test_invalid_series_and_chart_image_rejected(self):
        invalid = Path(self.temp.name) / 'bad.json'
        invalid.write_text(json.dumps({'labels':['a','b'], 'datasets':[{'label':'bad','data':[1]}]}))
        with self.assertRaises(ValueError): extract_chart(str(invalid))
        with self.assertRaisesRegex(ValueError, 'digitization'): extract_chart('chart.png')
