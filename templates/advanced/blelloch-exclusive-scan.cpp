// Template: Blelloch exclusive scan simulator.
// Signal: one associative scan benchmark where the whole lesson is the
// work-efficient up-sweep / down-sweep tree and the work/span viewpoint.
// Assumes: addition on a flat array of integers; the route is simulator-first.
// Exposes: blelloch_exclusive_scan().
// Complexity:
//   - intended parallel benchmark: O(n) work, O(log n) span
//   - this sequential emulator: O(n)
// Main trap: confusing exclusive scan with inclusive scan, or overclaiming the
// sequential simulator as a real multicore speedup result.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/advanced/parallel-algorithms/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/advanced/parallel-algorithms/parallelprefixsum/

#include <iostream>
#include <vector>

using namespace std;

vector<long long> blelloch_exclusive_scan(const vector<long long>& values) {
    if (values.empty()) {
        return {};
    }

    size_t m = 1;
    while (m < values.size()) {
        m <<= 1;
    }

    vector<long long> tree(m, 0);
    for (size_t i = 0; i < values.size(); ++i) {
        tree[i] = values[i];
    }

    for (size_t step = 1; step < m; step <<= 1) {
        for (size_t i = 0; i < m; i += (step << 1)) {
            tree[i + (step << 1) - 1] += tree[i + step - 1];
        }
    }

    tree[m - 1] = 0;
    for (size_t step = m >> 1; step > 0; step >>= 1) {
        for (size_t i = 0; i < m; i += (step << 1)) {
            const size_t left = i + step - 1;
            const size_t right = i + (step << 1) - 1;
            const long long saved_left = tree[left];
            tree[left] = tree[right];
            tree[right] += saved_left;
        }
    }

    return vector<long long>(tree.begin(), tree.begin() + static_cast<long long>(values.size()));
}

int main() {
    vector<long long> a = {3, 1, 7, 0, 4, 1, 6, 3};
    vector<long long> b = {2, 5, 1};

    for (long long x : blelloch_exclusive_scan(a)) {
        cout << x << ' ';
    }
    cout << '\n';

    for (long long x : blelloch_exclusive_scan(b)) {
        cout << x << ' ';
    }
    cout << '\n';
    return 0;
}
