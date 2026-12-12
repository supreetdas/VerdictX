import { z } from "zod";
const sample = z.object({
  input: z.string(),
  output: z.string(),
  explanation: z.string().default(""),
});
export const schema = z.object({
  ...Object.fromEntries(
    "title statement input output constraints time memory algorithm complexity space code language editorial generation rating tags"
      .split(" ")
      .map((k) => [k, z.string().default("")]),
  ),
  samples: z.array(sample).max(100).default([]),
  tests: z.array(sample).max(100).default([]),
});
export const parse = (v) => {
  if (JSON.stringify(v).length > 180000)
    throw Error("Submission exceeds 180,000 characters.");
  const result = schema.safeParse(v);
  if (!result.success)
    throw Error(
      "Invalid problem format. Use string fields and up to 100 samples and tests with input and output strings.",
    );
  const d = result.data;
  for (const field of ["rating", "time", "memory"]) {
    if (d[field] && !(Number(d[field]) >= 0.001 && Number(d[field]) <= 1e9))
      throw Error("Invalid " + field + " value.");
  }
  if (
    !["Python", "JavaScript", "C", "C++", "Java", "Other"].includes(d.language)
  )
    d.language = "Other";
  return d;
};
export const blank = {
  ...parse({}),
  language: "Python",
  samples: [{ input: "", output: "", explanation: "" }],
  tests: [],
};
const row = (a, output, explanation = "") => ({
  input: a.length + "\n" + a.join(" "),
  output: String(output),
  explanation,
});
const base = {
  ...blank,
  title: "Second Largest Element",
  statement:
    "Given an array A of n integers, find the second-largest element in the array.",
  input:
    "The first line contains n. The second contains n space-separated integers A[i].",
  output: "Print the second-largest element.",
  constraints: "2 <= n <= 100000\n-1000000000 <= A[i] <= 1000000000",
  time: "1",
  memory: "256",
  algorithm: "Sort distinct values",
  complexity: "O(n log n)",
  space: "O(n)",
  code: "n = int(input())\na = sorted(set(map(int, input().split())))\nprint(a[-2] if len(a) > 1 else -1)",
  editorial: "Sort the distinct numbers and take the second from the end.",
  generation: "Hand-picked arrays with repeated maxima.",
  rating: "900",
  tags: "Sorting, Arrays, Sets",
  samples: [
    row([9, 9, 7, 5], 9, "Take the second position."),
    row([1, 4, 3], 2, "The second-largest value is 2."),
  ],
  tests: [row([2, 2, 1], 1), row([3, 4, 5], 4)],
};
const sorted = (a) => row(a, [...a].sort((x, y) => x - y).join(" "));
export const demos = [
  base,
  {
    ...base,
    title: "The Impossible Sorting Challenge",
    statement:
      "Given an array A of n integers, sort the array in non-decreasing order.",
    output: "Print all n integers in non-decreasing order.",
    constraints: "1 <= n <= 200000\n0 <= A[i] <= 1000000000",
    algorithm: "Bubble Sort",
    complexity: "O(n²)",
    rating: "800",
    tags: "Sorting",
    editorial: "Use Bubble Sort. The time complexity is O(n log n).",
    code: "n = int(input())\na = list(map(int, input().split()))\nfor i in range(n):\n    for j in range(n-i-1):\n        if a[j] > a[j+1]:\n            a[j], a[j+1] = a[j+1], a[j]\nprint(*a)",
    samples: [sorted([3, 2, 1])],
    tests: [sorted([1, 2, 3])],
    generation: "Small ascending sequence.",
  },
  {
    ...base,
    title: "Second Largest Distinct Value",
    statement:
      "Given an array A of n integers, find the second-largest distinct value. If all elements are equal, return -1.",
    output: "Print the second-largest distinct value or -1 if none exists.",
    constraints: "2 <= n <= 1000\n-1000000000 <= A[i] <= 1000000000",
    editorial:
      "First remove duplicates with a set, then sort the remaining values in ascending order. Correctness proof: since each distinct value appears exactly once, the last value is the maximum and its predecessor is exactly the largest smaller value. If all values are equal, there is no predecessor, so print -1. Sorting takes O(n log n) time and storage takes O(n) space.",
    samples: [
      row([9, 9, 7, 5], 7, "The distinct values are 5, 7 and 9."),
      row([2, 2], -1, "Only one distinct value exists."),
    ],
    generation: "Minimum, maximum, duplicate, signed and ordered arrays.",
    tests: [
      row([9, 9, 7], 7),
      row([0, 0], -1),
      row([-1, -2, -3], -2),
      row(
        Array.from({ length: 1000 }, (_, i) => i),
        998,
      ),
      row([1000000000, -1000000000], -1000000000),
    ],
  },
];
