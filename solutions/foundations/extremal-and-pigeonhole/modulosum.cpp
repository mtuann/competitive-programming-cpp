// Codeforces 577B Modulo Sum: is there a non-empty subsequence (any subset of positions) whose sum
// is divisible by m? Print YES or NO. Limits: 1 <= n <= 1e6, 2 <= m <= 1e3, 0 <= a_i <= 1e9.
// Idea (pigeonhole): the m + 1 prefix sums P_0..P_m of the first m elements fall into m remainder
// classes, so two are equal and the elements between them form a block whose sum is divisible by m.
// So n >= m means YES without reading the values. Otherwise n < m <= 1000 and a DP over the m
// remainders (which remainders do non-empty subsets of the first k items reach?) costs O(n * m).
// Complexity: O(1) when n >= m, else O(n * m) < 1e6 time and O(m) memory.
// Assumes: the items are read one by one; reach[] is indexed by remainder 0..m-1.
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/foundations/thinking/extremal-and-pigeonhole/
#include <iostream>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, m;
    cin >> n >> m;
    if (n >= m) {                    // pigeonhole: two of P_0..P_m share a remainder
        cout << "YES\n";
        return 0;
    }
    vector<char> reach(m, 0);        // reach[s]: some non-empty subset of the items so far has sum = s (mod m)
    for (int i = 0; i < n; ++i) {
        long long x;
        cin >> x;
        int r = (int)(x % m);
        vector<char> next = reach;   // a new row: item i is used at most once
        next[r] = 1;                 // the subset {item i} alone
        for (int s = 0; s < m; ++s)
            if (reach[s]) next[(s + r) % m] = 1;  // an old subset plus item i
        reach.swap(next);
    }
    cout << (reach[0] ? "YES" : "NO") << '\n';
    return 0;
}
