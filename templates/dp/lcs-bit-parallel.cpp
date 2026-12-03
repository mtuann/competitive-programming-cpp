// Template: bit-parallel LCS length (Allison-Dix / Hyyro row update): one row of the LCS table as a bit vector.
// Signal: only the LCS length is needed and n * m is too large for O(nm) (n = m = 50 000: 2.5 * 10^9 cells),
//   but n * m / 64 fits (about 4 * 10^7 word operations).
// Idea: in a row of the LCS table, dp[i][j] - dp[i][j-1] is 0 or 1. Bit j of V is 0 exactly where the row
//   steps up; for each character c of a: U = V & match[c]; V = (V + U) | (V - U), with + and - carried
//   across 64-bit words. The LCS length = the number of 0 bits among the m low bits of V.
// Assumes: 0-based std::string a, b; bit j (0-based) of V stands for column j + 1 of the row; chars are bytes.
// Exposes: lcs_length_bits(a, b) -> LCS length.
// Complexity: O(n * ceil(m / 64)) time, O(256 * ceil(m / 64)) words of memory for the match masks.
// Main trap: forgetting the carry (borrow) between words, or counting zeros above bit m - 1.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/dp/sequence-alignment-lcs-edit-distance/

#include <cstdint>
#include <iostream>
#include <string>
#include <vector>

using namespace std;

int lcs_length_bits(const string &a, const string &b) {
    int m = b.size(), W = (m + 63) / 64;
    vector<vector<uint64_t>> match(256, vector<uint64_t>(W, 0));
    for (int j = 0; j < m; ++j) match[(unsigned char)b[j]][j >> 6] |= 1ULL << (j & 63);
    vector<uint64_t> V(W, ~0ULL);
    for (char ch : a) {
        const vector<uint64_t> &M = match[(unsigned char)ch];
        uint64_t carry = 0, borrow = 0;
        for (int w = 0; w < W; ++w) {
            uint64_t v = V[w], u = v & M[w];
            uint64_t sum = v + u, s2 = sum + carry;                    // V + U with carry
            carry = (sum < v) | (s2 < sum);
            uint64_t diff = v - u, d2 = diff - borrow;                 // V - U with borrow
            borrow = (v < u) | (diff < borrow);
            V[w] = s2 | d2;
        }
    }
    int zeros = 0;
    for (int j = 0; j < m; ++j) zeros += !((V[j >> 6] >> (j & 63)) & 1);
    return zeros;
}

int main() {
    cout << lcs_length_bits("ABCBDA", "BDCAB") << '\n';  // 3
    return 0;
}
