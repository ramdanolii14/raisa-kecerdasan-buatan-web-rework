// Dibuat oleh tools/train_demo.py dari data sintetis.
import type { Model } from './model.ts'
export const demo: Model = {
  "format": "raisa-1",
  "name": "Pohon keputusan sintetis",
  "demo": true,
  "features": [
    {
      "name": "quiz_score",
      "source": "quiz_score"
    },
    {
      "name": "previous_average",
      "source": "previous_average"
    },
    {
      "name": "attempt_count",
      "source": "attempt_count"
    }
  ],
  "labels": [
    {
      "value": "remedial",
      "title": "Perlu penguatan konsep",
      "target": "remedial"
    },
    {
      "value": "practice",
      "title": "Latihan terarah",
      "target": "practice"
    },
    {
      "value": "advanced",
      "title": "Siap ke materi lanjutan",
      "target": "advanced"
    }
  ],
  "tree": {
    "index": 0,
    "at": 67.74540710449219,
    "left": {
      "index": 0,
      "at": 55.2588996887207,
      "left": {
        "label": "remedial"
      },
      "right": {
        "index": 1,
        "at": 60.50497245788574,
        "left": {
          "label": "remedial"
        },
        "right": {
          "label": "practice"
        }
      }
    },
    "right": {
      "index": 1,
      "at": 75.21275329589844,
      "left": {
        "index": 0,
        "at": 68.68806838989258,
        "left": {
          "label": "practice"
        },
        "right": {
          "label": "practice"
        }
      },
      "right": {
        "index": 0,
        "at": 81.60186004638672,
        "left": {
          "label": "practice"
        },
        "right": {
          "index": 2,
          "at": 3.5,
          "left": {
            "label": "advanced"
          },
          "right": {
            "label": "advanced"
          }
        }
      }
    }
  }
}
