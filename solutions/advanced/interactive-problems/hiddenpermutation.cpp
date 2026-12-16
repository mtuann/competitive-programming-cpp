// Problem: Hidden Permutation
// Judge: CSES 3139
// Source URL: https://cses.fi/problemset/task/3139
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/advanced/interactive-problems/hiddenpermutation/
// Interactive: a hidden permutation a_1..a_n of 1..n (1 <= n <= 1000); "? i j" gets YES when a_i < a_j;
// at most 10^4 questions, then "! a_1 ... a_n".
// Idea: sort the indices 1..n by their hidden values, using one question per comparison. Merge sort makes
// at most n*ceil(log2 n) - 2^ceil(log2 n) + 1 = 8977 comparisons for n = 1000, inside the budget
// (std::sort gives no such worst-case bound). The index in sorted position r (0-based) has a = r + 1.

#include <iostream>
#include <string>
#include <vector>

using namespace std;

// Ask "? i j", flush, and return true when a_i < a_j.
bool less_than(int i, int j) {
    cout << "? " << i << ' ' << j << endl;  // endl = '\n' + flush
    string reply;
    cin >> reply;
    return reply == "YES";
}

// Sort idx[lo, hi) by hidden value; a merge asks at most (len - 1) questions.
void merge_sort(vector<int> &idx, vector<int> &buf, int lo, int hi) {
    if (hi - lo <= 1) return;
    int mid = (lo + hi) / 2;
    merge_sort(idx, buf, lo, mid);
    merge_sort(idx, buf, mid, hi);
    int i = lo, j = mid, k = lo;
    while (i < mid && j < hi) buf[k++] = less_than(idx[j], idx[i]) ? idx[j++] : idx[i++];
    while (i < mid) buf[k++] = idx[i++];
    while (j < hi) buf[k++] = idx[j++];
    for (int t = lo; t < hi; ++t) idx[t] = buf[t];
}

int main() {
    int n;
    cin >> n;
    vector<int> idx(n), buf(n);
    for (int i = 0; i < n; ++i) idx[i] = i + 1;
    merge_sort(idx, buf, 0, n);
    vector<int> a(n + 1);
    for (int r = 0; r < n; ++r) a[idx[r]] = r + 1;  // the r-th smallest has value r + 1
    cout << '!';
    for (int i = 1; i <= n; ++i) cout << ' ' << a[i];
    cout << endl;
    return 0;
}
