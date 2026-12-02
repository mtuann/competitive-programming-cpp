// Template: monotonic stack for nearest strictly smaller value on the left.
// Signal: first smaller / greater boundary in one linear scan where domination
// is permanent.
// Assumes: each answer is decided once, equal-value tie policy is explicit, and
// later elements never resurrect a popped candidate; 1-based a[1..n] (a[0] unused), 0 means "none".
// Exposes: nearest_smaller_left(a) returning prev[1..n], the previous strictly smaller
// position (1-based, printable as is), or 0 when none exists.
// Complexity: O(n) total because every index is pushed once and popped once.
// Main trap: using '>' instead of '>=' and silently changing strict-smaller
// semantics when equal values appear.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/monotonic-stack-queue/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/monotonic-stack-queue/nearestsmallervalues/

#include <iostream>
#include <vector>

using namespace std;

template <class T>
vector<int> nearest_smaller_left(const vector<T>& a) {  // a[1..n], a.size() = n + 1
    int n = static_cast<int>(a.size()) - 1;
    vector<int> prev(n + 1, 0);  // prev[0] unused; 0 = no smaller value
    vector<int> st;

    for (int i = 1; i <= n; ++i) {
        while (!st.empty() && a[st.back()] >= a[i]) {
            st.pop_back();
        }
        prev[i] = st.empty() ? 0 : st.back();
        st.push_back(i);
    }
    return prev;
}

int main() {
    vector<int> a = {0, 2, 5, 1, 4, 8, 3, 2, 5};  // a[1..8]
    vector<int> prev = nearest_smaller_left(a);
    int n = static_cast<int>(a.size()) - 1;
    for (int i = 1; i <= n; ++i) {
        cout << prev[i] << (i == n ? '\n' : ' ');
    }
    return 0;  // 0 1 0 3 4 3 3 7
}
