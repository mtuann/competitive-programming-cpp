// Template: Z-function
// Signal: how long the prefix of s matches starting at every position: matching via p + '#' + t,
//         borders (i + z[i] == n), periods, prefix occurrences.
// Assumes: 0-based std::string; z[i] = length of the longest common prefix of s and s[i, n);
//          z[0] = 0 by convention (some books use z[0] = n); the Z-box [l, r) is half-open:
//          s[l, r) == s[0, r - l), r = the furthest right end found so far.
// Exposes: z_function(s).
// Complexity: O(n) time (at most 2n character comparisons), O(n) memory for z.
// Main trap: mixing inclusive and half-open r, or mirroring with z[i - l] without the cap r - i.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/strings/z-function/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/strings/z-function/findingperiods/

#include <iostream>
#include <string>
#include <vector>

using namespace std;

vector<int> z_function(const string &s) {
    int n = static_cast<int>(s.size());
    vector<int> z(n, 0);
    int l = 0, r = 0;
    for (int i = 1; i < n; ++i) {
        if (i < r) z[i] = min(r - i, z[i - l]);
        while (i + z[i] < n && s[z[i]] == s[i + z[i]]) ++z[i];
        if (i + z[i] > r) {
            l = i;
            r = i + z[i];
        }
    }
    return z;
}

int main() {
    vector<int> z = z_function("aaaaa");
    cout << z[1] << '\n';
    return 0;
}
